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
import type { GamesRepository } from "../../repositories/mahjong/games.repository.js";
import type { MatchesRepository } from "../../repositories/mahjong/matches.repository.js";
import { getMatchGames } from "./games.service.js";

/**
 * [一覧取得] 全対局を日時降順で取得（参加プレーヤー情報・ゲーム数・収支付き）
 */
export const getMatches = async (
	repo: MatchesRepository,
): Promise<MatchWithPlayers[]> => {
	const allMatches = await repo.findAll();

	if (allMatches.length === 0) return [];

	const matchIds = allMatches.map((m) => m.id);

	const allMatchPlayers = await repo.findMatchPlayersByMatchIds(matchIds);
	const allGames = await repo.findGamesByMatchIds(matchIds);

	const gameIds = allGames.map((g) => g.id);
	const allScores = await repo.findScoresByGameIds(gameIds);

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
	repo: MatchesRepository,
	gamesRepo: GamesRepository,
): Promise<MatchDetail> => {
	const match = await repo.findById(id);
	if (!match) {
		throw new NotFoundError(`Match with ID ${id} not found.`);
	}

	const matchPlayerRows = await repo.findMatchPlayersByMatchId(id);
	const playerIds = matchPlayerRows.map((mp) => mp.player_id);
	const playerRows = await repo.findPlayersByIds(playerIds);

	const playersWithChip = playerRows.map((p) => {
		const chip = matchPlayerRows.find((mp) => mp.player_id === p.id)?.chip ?? 0;
		return {
			...p,
			chip,
			chip_profit: calcChipProfit(chip, match.chip_rate),
		};
	});

	const matchGames = await getMatchGames(id, gamesRepo);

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
	repo: MatchesRepository,
): Promise<Matches> => {
	const { player_ids, chips, ...matchData } = data;
	return repo.createWithPlayers(matchData, player_ids, chips);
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
	repo: MatchesRepository,
): Promise<Matches> => {
	const { player_ids, chips, ...matchData } = data;
	const updated = await repo.updateWithPlayers(
		id,
		matchData,
		player_ids,
		chips,
	);
	if (!updated) {
		throw new NotFoundError(`Match with ID ${id} not found.`);
	}
	return updated;
};

/**
 * [削除] 対局と関連データをトランザクションで削除
 */
export const deleteMatch = async (
	id: number,
	repo: MatchesRepository,
): Promise<void> => {
	const deleted = await repo.deleteWithRelated(id);
	if (!deleted) {
		throw new NotFoundError(`Match with ID ${id} not found.`);
	}
};
