import type { GameWithScores, Matches } from "../../types/mahjong.js";

/** 4麻・3麻の返し点（レート精算の基準点） */
const KAESHI_SCORES: Record<number, number> = {
	4: 30000,
	3: 40000,
};

/** 4麻・3麻の配給原点（各自がゲーム開始時に持つ点数） */
const BASE_SCORES: Record<number, number> = {
	4: 25000,
	3: 35000,
};

/** 順位ウマテーブル（4人・3人） */
const UMA_TABLE: Record<string, Record<number, number[]>> = {
	"10-20": {
		4: [20, 10, -10, -20],
		3: [20, 0, -20],
	},
};

export type GameScoreResult = {
	player_id: number;
	score: number;
	rank: number;
	rate_profit: number; // 点数収支（P）
	uma: number; // 順位ウマ（P）
};

export type PlayerBalance = {
	player_id: number;
	player_name: string;
	player_color: string;
	game_results: (GameScoreResult | null)[];
	total_rate_profit: number;
	total_uma: number;
	game_fee_total: number;
	chip_profit: number;
	final_balance: number;
};

/**
 * 1ゲームの点数収支と順位ウマを計算する
 */
export const calcGameResults = (
	game: GameWithScores,
	match: Pick<Matches, "match_type" | "rate" | "uma_type">,
): GameScoreResult[] => {
	// P換算は返し点（精算基準点）との差で計算する
	const kaeshi = KAESHI_SCORES[match.match_type] ?? 30000;
	const baseScore = BASE_SCORES[match.match_type] ?? 25000;

	// 点数の降順でソートして順位を決定
	const sorted = [...game.scores].sort((a, b) => b.score - a.score);
	const umaArr = UMA_TABLE[match.uma_type]?.[sorted.length] ?? [];

	// オカ = (返し点 - 配給原点) × 人数をP換算してトップに加算
	const oka =
		Math.trunc(((kaeshi - baseScore) * sorted.length) / 1000) * match.rate;

	return sorted.map((s, i) => {
		const diff = s.score - kaeshi;
		// 千点単位で切り捨ててレートをかけてP換算、トップ(i===0)にオカを加算
		const rate_profit =
			Math.trunc(diff / 1000) * match.rate + (i === 0 ? oka : 0);
		// ウマ値は千点単位なのでレートをかけてP換算する
		const uma = (umaArr[i] ?? 0) * match.rate;

		return {
			player_id: s.player_id,
			score: s.score,
			rank: i + 1,
			rate_profit,
			uma,
		};
	});
};

/**
 * 対局全体のプレーヤーごとの収支を計算する
 */
export const calcMatchBalance = (
	match: Pick<
		Matches,
		| "match_type"
		| "rate"
		| "uma_type"
		| "game_fee"
		| "fly_threshold"
		| "bottom_uma"
	>,
	games: GameWithScores[],
	players: { id: number; name: string; color: string; chip_profit?: number }[],
): PlayerBalance[] => {
	const gameCount = games.length;

	return players.map((player) => {
		const game_results: (GameScoreResult | null)[] = games.map((game) => {
			const results = calcGameResults(game, match);
			return results.find((r) => r.player_id === player.id) ?? null;
		});

		const total_rate_profit = game_results.reduce(
			(sum, r) => sum + (r?.rate_profit ?? 0),
			0,
		);
		const total_uma = game_results.reduce((sum, r) => sum + (r?.uma ?? 0), 0);
		// ゲーム代は1ゲームあたりN P × ゲーム数を全員から差し引く
		const game_fee_total = -(match.game_fee * gameCount);
		// チップ収支はサーバー側で算出済み（(現在枚数 - BASE_CHIP) × chip_rate）
		const chip_profit = player.chip_profit ?? 0;
		const final_balance =
			total_rate_profit + total_uma + game_fee_total + chip_profit;

		return {
			player_id: player.id,
			player_name: player.name,
			player_color: player.color,
			game_results,
			total_rate_profit,
			total_uma,
			game_fee_total,
			chip_profit,
			final_balance,
		};
	});
};
