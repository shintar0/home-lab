import { eq, inArray } from "drizzle-orm";
import {
	gameScores,
	games,
	matches,
	matchPlayers,
	players,
} from "../../../db/schema/mahjong.js";
import type {
	MatchDetail,
	Matches,
	MatchWithPlayers,
} from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import {
	BASE_SCORES,
	calcChipProfit,
	KAESHI_SCORES,
	UMA_TABLE,
} from "../../lib/mahjong/score.js";
import { getMatchGames } from "./games.service.js";

/**
 * [一覧取得] 全対局を日時降順で取得（参加プレーヤー情報・ゲーム数・収支付き）
 */
export const getMatches = async (
	db: typeof import("../../db.js").db,
): Promise<MatchWithPlayers[]> => {
	const allMatches = await db.select().from(matches).orderBy(matches.played_at);

	if (allMatches.length === 0) return [];

	const matchIds = allMatches.map((m) => m.id);

	const allMatchPlayers = await db
		.select({
			match_id: matchPlayers.match_id,
			player_id: matchPlayers.player_id,
			player_name: players.name,
			chip: matchPlayers.chip,
		})
		.from(matchPlayers)
		.innerJoin(players, eq(matchPlayers.player_id, players.id))
		.where(inArray(matchPlayers.match_id, matchIds));

	const allGames = await db
		.select({ match_id: games.match_id, id: games.id })
		.from(games)
		.where(inArray(games.match_id, matchIds));

	// プレーヤーごとの収支計算に必要なゲームスコアを一括取得
	const gameIds = allGames.map((g) => g.id);
	const allScores =
		gameIds.length > 0
			? await db
					.select({
						game_id: gameScores.game_id,
						player_id: gameScores.player_id,
						score: gameScores.score,
					})
					.from(gameScores)
					.where(inArray(gameScores.game_id, gameIds))
			: [];

	return allMatches.map((match) => {
		const matchPlayerRows = allMatchPlayers.filter(
			(mp) => mp.match_id === match.id,
		);
		const gameRows = allGames.filter((g) => g.match_id === match.id);

		const kaeshi = KAESHI_SCORES[match.match_type] ?? 30000;
		const baseScore = BASE_SCORES[match.match_type] ?? 25000;
		const umaArr = UMA_TABLE[match.uma_type]?.[matchPlayerRows.length] ?? [];
		const oka =
			Math.trunc(((kaeshi - baseScore) * matchPlayerRows.length) / 1000) *
			match.rate;

		// プレーヤーごとに全ゲームの収支を合計する
		const player_balances = matchPlayerRows.map((mp) => {
			let total_rate_profit = 0;
			let total_uma = 0;

			for (const game of gameRows) {
				const gameScoreRows = allScores.filter((s) => s.game_id === game.id);
				const sorted = [...gameScoreRows].sort((a, b) => b.score - a.score);
				const playerIdx = sorted.findIndex((s) => s.player_id === mp.player_id);
				if (playerIdx < 0) continue;

				const diff = sorted[playerIdx].score - kaeshi;
				const rate_profit =
					Math.trunc(diff / 1000) * match.rate + (playerIdx === 0 ? oka : 0);
				const uma = (umaArr[playerIdx] ?? 0) * match.rate;
				total_rate_profit += rate_profit;
				total_uma += uma;
			}

			const game_fee_total = -(match.game_fee * gameRows.length);
			const chip_profit = calcChipProfit(mp.chip, match.chip_rate);
			const final_balance =
				total_rate_profit + total_uma + game_fee_total + chip_profit;

			return {
				player_id: mp.player_id,
				player_name: mp.player_name,
				final_balance,
			};
		});

		return {
			...match,
			player_ids: matchPlayerRows.map((mp) => mp.player_id),
			player_names: matchPlayerRows.map((mp) => mp.player_name),
			game_count: gameRows.length,
			player_balances,
		};
	});
};

/**
 * [個別取得] IDで対局詳細を取得（プレーヤー・ゲーム・スコア全込み）
 */
export const getMatchById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<MatchDetail> => {
	const result = await db
		.select()
		.from(matches)
		.where(eq(matches.id, id))
		.limit(1);
	const match = result[0];
	if (!match) {
		throw new NotFoundError(`Match with ID ${id} not found.`);
	}

	// チップ枚数を含むmatch_players情報を取得
	const matchPlayerRows = await db
		.select({
			player_id: matchPlayers.player_id,
			chip: matchPlayers.chip,
		})
		.from(matchPlayers)
		.where(eq(matchPlayers.match_id, id));
	const playerIds = matchPlayerRows.map((mp) => mp.player_id);
	const playerRows =
		playerIds.length > 0
			? await db.select().from(players).where(inArray(players.id, playerIds))
			: [];

	// プレーヤー情報にチップ枚数と収支を付加
	const playersWithChip = playerRows.map((p) => {
		const chip = matchPlayerRows.find((mp) => mp.player_id === p.id)?.chip ?? 0;
		return {
			...p,
			chip,
			// (chip - BASE_CHIP) × chip_rateでチップ収支をサーバー側で算出
			chip_profit: calcChipProfit(chip, match.chip_rate),
		};
	});

	const matchGames = await getMatchGames(id, db);

	return {
		...match,
		players: playersWithChip,
		games: matchGames,
	};
};

/**
 * [新規作成] 対局と参加プレーヤーをトランザクションで作成
 */
export const createMatch = async (
	data: Omit<Matches, "id" | "created_at" | "updated_at"> & {
		player_ids: number[];
		chips?: number[];
	},
	db: typeof import("../../db.js").db,
): Promise<Matches> => {
	return await db.transaction(async (tx) => {
		const { player_ids, chips, ...matchData } = data;

		const matchResult = await tx.insert(matches).values(matchData).returning();
		const createdMatch = matchResult[0];

		await tx.insert(matchPlayers).values(
			player_ids.map((player_id, i) => ({
				match_id: createdMatch.id,
				player_id,
				chip: chips?.[i] ?? 0,
			})),
		);

		return createdMatch;
	});
};

/**
 * [更新] 対局と参加プレーヤーをトランザクションで更新
 */
export const updateMatch = async (
	id: number,
	data: Omit<Matches, "id" | "created_at" | "updated_at"> & {
		player_ids: number[];
		chips?: number[];
	},
	db: typeof import("../../db.js").db,
): Promise<Matches> => {
	return await db.transaction(async (tx) => {
		const { player_ids, chips, ...matchData } = data;

		const matchResult = await tx
			.update(matches)
			.set({ ...matchData, updated_at: new Date() })
			.where(eq(matches.id, id))
			.returning();
		if (!matchResult[0]) {
			throw new NotFoundError(`Match with ID ${id} not found.`);
		}

		await tx.delete(matchPlayers).where(eq(matchPlayers.match_id, id));
		await tx.insert(matchPlayers).values(
			player_ids.map((player_id, i) => ({
				match_id: id,
				player_id,
				chip: chips?.[i] ?? 0,
			})),
		);

		return matchResult[0];
	});
};

/**
 * [削除] 対局と関連データをトランザクションで削除
 */
export const deleteMatch = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	await db.transaction(async (tx) => {
		const gameRows = await tx
			.select({ id: games.id })
			.from(games)
			.where(eq(games.match_id, id));

		if (gameRows.length > 0) {
			const gameIds = gameRows.map((g) => g.id);
			await tx.delete(gameScores).where(inArray(gameScores.game_id, gameIds));
		}
		await tx.delete(games).where(eq(games.match_id, id));
		await tx.delete(matchPlayers).where(eq(matchPlayers.match_id, id));

		const result = await tx
			.delete(matches)
			.where(eq(matches.id, id))
			.returning();
		if (!result[0]) {
			throw new NotFoundError(`Match with ID ${id} not found.`);
		}
	});
};
