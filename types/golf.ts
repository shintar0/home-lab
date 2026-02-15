import { Rounds } from "../db/schema/golf";

/**
 * ラウンドとコース情報を含むレスポンス型
 */
export type RoundWithCourses = Rounds & {
	course_ids: number[];
};

/**
 * ゴルフサマリーのレスポンス型
 */
export type GolfSummary = {
	/** ベストスコア情報（ラウンドがない場合はnull） */
	best: {
		/** ラウンドID */
		round_id: number;
		/** プレイ日 */
		played_at: Date;
		/** ゴルフ場名 */
		club_name: string;
		/** コース名（複数の場合はカンマ区切り） */
		course_names: string;
		/** 総ストローク数 */
		total_strokes: number;
		/** 総パット数 */
		total_putters: number;
	} | null;
	/** 平均スコア（ラウンドがない場合はnull） */
	average_strokes: number | null;
	/** 平均パット数（ラウンドがない場合はnull） */
	average_putters: number | null;
	/** 対象ラウンド数 */
	round_count: number;
};

/**
 * ラウンドごとのスコア情報
 */
export type RoundScoreInfo = {
	round_id: number;
	played_at: Date;
	club_name: string;
	course_names: string;
	total_strokes: number;
	total_putters: number;
};

/**
 * ラウンド一括登録のレスポンス型
 */
export type RoundBulkCreateResult = {
	round_id: number;
	played_at: Date;
	club_id: number;
	course_ids: number[];
	score_ids: number[];
};
