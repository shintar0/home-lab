import { eq, inArray } from "drizzle-orm";
import {
	gameScores,
	games,
	matches,
	players,
} from "../../../db/schema/mahjong.js";
import type { GameWithScores } from "../../../types/mahjong.js";
import { calcKaeshiScore } from "../../lib/mahjong/score.js";

type DbType = typeof import("../../db.js").db;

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

/** スコア付きゲームの取得に使う共通クエリ */
const selectScoreRows = (db: DbType, gameId: number) =>
	db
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
		.where(eq(gameScores.game_id, gameId));

/** Repository インターフェース */
export interface GamesRepository {
	findByMatchId(matchId: number): Promise<GameWithScores[]>;
	create(data: {
		match_id: number;
		scores: { player_id: number; score: number }[];
	}): Promise<GameWithScores>;
	update(
		id: number,
		scores: { player_id: number; score: number }[],
	): Promise<GameWithScores | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createGamesRepository = (db: DbType): GamesRepository => ({
	findByMatchId: async (matchId) => {
		// kaeshi_score計算にmatch_typeが必要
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
	},

	create: async (data) => {
		return await db.transaction(async (tx) => {
			// kaeshi_score計算にmatch_typeが必要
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

			const scoreRows = await selectScoreRows(
				tx as unknown as DbType,
				createdGame.id,
			);

			return { ...createdGame, scores: addKaeshiScore(scoreRows, matchType) };
		});
	},

	update: async (id, scores) => {
		return await db.transaction(async (tx) => {
			const gameResult = await tx
				.select()
				.from(games)
				.where(eq(games.id, id))
				.limit(1);
			if (!gameResult[0]) {
				return undefined;
			}

			// kaeshi_score計算にmatch_typeが必要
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

			const scoreRows = await selectScoreRows(tx as unknown as DbType, id);

			return {
				...updatedGame[0],
				scores: addKaeshiScore(scoreRows, matchType),
			};
		});
	},

	delete: async (id) => {
		return await db.transaction(async (tx) => {
			await tx.delete(gameScores).where(eq(gameScores.game_id, id));
			const result = await tx.delete(games).where(eq(games.id, id)).returning();
			return result.length > 0;
		});
	},
});
