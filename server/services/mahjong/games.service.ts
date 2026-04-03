import { eq, inArray } from "drizzle-orm";
import {
	gameScores,
	games,
	matches,
	players,
} from "../../../db/schema/mahjong.js";
import type { GameWithScores } from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { calcKaeshiScore } from "../../lib/mahjong/score.js";

/** スコアクエリ結果にkaeshi_scoreを付与するヘルパー */
const addKaeshiScore = (
	scoreRows: {
		id: number;
		game_id: number;
		player_id: number;
		score: number;
		created_at: Date;
		updated_at: Date;
		player_name: string;
		player_color: string;
	}[],
	matchType: number,
) =>
	scoreRows.map((s) => ({
		...s,
		kaeshi_score: calcKaeshiScore(s.score, matchType),
	}));

/**
 * [一覧取得] 対局IDに紐づくゲーム一覧をスコア付きで取得
 */
export const getMatchGames = async (
	matchId: number,
	db: typeof import("../../db.js").db,
): Promise<GameWithScores[]> => {
	// match_typeはkaeshi_score計算に必要
	const matchRow = await db
		.select({ match_type: matches.match_type })
		.from(matches)
		.where(eq(matches.id, matchId))
		.limit(1);
	const matchType = matchRow[0]?.match_type ?? 4;

	const gameRows = await db
		.select()
		.from(games)
		.where(eq(games.match_id, matchId))
		.orderBy(games.created_at);

	if (gameRows.length === 0) return [];

	const gameIds = gameRows.map((g) => g.id);
	const scoreRows = await db
		.select({
			id: gameScores.id,
			game_id: gameScores.game_id,
			player_id: gameScores.player_id,
			score: gameScores.score,
			created_at: gameScores.created_at,
			updated_at: gameScores.updated_at,
			player_name: players.name,
			player_color: players.color,
		})
		.from(gameScores)
		.innerJoin(players, eq(gameScores.player_id, players.id))
		.where(inArray(gameScores.game_id, gameIds));

	return gameRows.map((game) => ({
		...game,
		scores: addKaeshiScore(
			scoreRows.filter((s) => s.game_id === game.id),
			matchType,
		),
	}));
};

/**
 * [新規作成] ゲームとスコアをトランザクションで一括作成
 */
export const createGame = async (
	data: {
		match_id: number;
		scores: { player_id: number; score: number }[];
	},
	db: typeof import("../../db.js").db,
): Promise<GameWithScores> => {
	return await db.transaction(async (tx) => {
		// match_typeはkaeshi_score計算に必要
		const matchRow = await tx
			.select({ match_type: matches.match_type })
			.from(matches)
			.where(eq(matches.id, data.match_id))
			.limit(1);
		const matchType = matchRow[0]?.match_type ?? 4;

		const gameResult = await tx
			.insert(games)
			.values({ match_id: data.match_id })
			.returning();
		const createdGame = gameResult[0];

		await tx.insert(gameScores).values(
			data.scores.map((s) => ({
				game_id: createdGame.id,
				player_id: s.player_id,
				score: s.score,
			})),
		);

		const scoreRows = await tx
			.select({
				id: gameScores.id,
				game_id: gameScores.game_id,
				player_id: gameScores.player_id,
				score: gameScores.score,
				created_at: gameScores.created_at,
				updated_at: gameScores.updated_at,
				player_name: players.name,
				player_color: players.color,
			})
			.from(gameScores)
			.innerJoin(players, eq(gameScores.player_id, players.id))
			.where(eq(gameScores.game_id, createdGame.id));

		return { ...createdGame, scores: addKaeshiScore(scoreRows, matchType) };
	});
};

/**
 * [更新] ゲームのスコアを全削除して再登録し、最新状態を返す
 */
export const updateGame = async (
	id: number,
	scores: { player_id: number; score: number }[],
	db: typeof import("../../db.js").db,
): Promise<GameWithScores> => {
	return await db.transaction(async (tx) => {
		const gameResult = await tx
			.select()
			.from(games)
			.where(eq(games.id, id))
			.limit(1);
		if (!gameResult[0]) {
			throw new NotFoundError(`Game with ID ${id} not found.`);
		}

		// match_typeはkaeshi_score計算に必要
		const matchRow = await tx
			.select({ match_type: matches.match_type })
			.from(matches)
			.where(eq(matches.id, gameResult[0].match_id))
			.limit(1);
		const matchType = matchRow[0]?.match_type ?? 4;

		await tx.delete(gameScores).where(eq(gameScores.game_id, id));
		await tx.insert(gameScores).values(
			scores.map((s) => ({
				game_id: id,
				player_id: s.player_id,
				score: s.score,
			})),
		);

		const updatedGame = await tx
			.update(games)
			.set({ updated_at: new Date() })
			.where(eq(games.id, id))
			.returning();

		const scoreRows = await tx
			.select({
				id: gameScores.id,
				game_id: gameScores.game_id,
				player_id: gameScores.player_id,
				score: gameScores.score,
				created_at: gameScores.created_at,
				updated_at: gameScores.updated_at,
				player_name: players.name,
				player_color: players.color,
			})
			.from(gameScores)
			.innerJoin(players, eq(gameScores.player_id, players.id))
			.where(eq(gameScores.game_id, id));

		return { ...updatedGame[0], scores: addKaeshiScore(scoreRows, matchType) };
	});
};

/**
 * [削除] ゲームとスコアをトランザクションで削除
 */
export const deleteGame = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	await db.transaction(async (tx) => {
		await tx.delete(gameScores).where(eq(gameScores.game_id, id));
		const result = await tx.delete(games).where(eq(games.id, id)).returning();
		if (!result[0]) {
			throw new NotFoundError(`Game with ID ${id} not found.`);
		}
	});
};
