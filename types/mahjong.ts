import type {
	gameScores,
	games,
	matches,
	matchPlayers,
	players,
} from "../db/schema/mahjong.js";

export type Players = typeof players.$inferSelect;
export type Matches = typeof matches.$inferSelect;
export type MatchPlayers = typeof matchPlayers.$inferSelect;
export type Games = typeof games.$inferSelect;
export type GameScores = typeof gameScores.$inferSelect;

// 対局一覧表示用（参加プレーヤー情報・ゲーム数・収支付き）
export type MatchWithPlayers = Matches & {
	player_ids: number[];
	player_names: string[];
	game_count: number;
	player_balances: {
		player_id: number;
		player_name: string;
		final_balance: number;
	}[];
};

// ゲームスコア（プレーヤー情報付き）
export type GameScoreWithPlayer = GameScores & {
	player_name: string;
	player_color: string;
	/** 返し後の精算点数（API側で算出） */
	kaeshi_score: number;
};

// ゲーム（スコア付き）
export type GameWithScores = Games & {
	scores: GameScoreWithPlayer[];
};

// 対局詳細（プレーヤー情報・ゲーム・スコア全込み）
export type MatchDetail = Matches & {
	/** 対局参加プレーヤー（チップ枚数・収支付き） */
	players: (Players & { chip: number; chip_profit: number })[];
	games: GameWithScores[];
};
