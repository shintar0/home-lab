import {
	clubClubTags,
	clubs,
	clubTags,
	companions,
	courses,
	holes,
	myClubs,
	roundCompanions,
	roundCourses,
	rounds,
	scores,
} from "../db/schema/golf.js";

/**
 * ゴルフ場（schema: golf, table: clubs）
 * @property id - ゴルフ場ID（主キー）
 * @property name - ゴルフ場名（ユニーク, Not Null）
 * @property address - 住所
 * @property latitude - 緯度
 * @property longitude - 経度
 * @property visited - 訪問済みフラグ（Not Null、デフォルトfalse）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Clubs = typeof clubs.$inferSelect;

/** ゴルフ場タグ（schema: golf, table: club_tags） */
export type ClubTag = typeof clubTags.$inferSelect;

/** ゴルフ場タグ中間テーブル（schema: golf, table: club_club_tags） */
export type ClubClubTag = typeof clubClubTags.$inferSelect;

/** タグ付きゴルフ場（一覧取得・詳細モーダルのレスポンス用） */
export interface ClubWithTags extends Clubs {
	/** 紐付けられたタグ一覧 */
	tags: ClubTag[];
}

/** 同伴者（schema: golf, table: companions） */
export type Companion = typeof companions.$inferSelect;

/** ラウンドと同伴者の中間テーブル（schema: golf, table: round_companions） */
export type RoundCompanion = typeof roundCompanions.$inferSelect;

/**
 * コース（schema: golf, table: courses）
 * @property id - コースID（主キー）
 * @property club_id - ゴルフ場ID（Not Null）
 * @property name - コース名（Not Null）
 * @property hole_count - ホール数（Not Null、デフォルト9）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Courses = typeof courses.$inferSelect;

/**
 * ホール（schema: golf, table: holes）
 * @property id - ホールID（主キー）
 * @property course_id - コースID（Not Null）
 * @property hole_number - ホール番号（Not Null）
 * @property par - パー（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Holes = typeof holes.$inferSelect;

/**
 * ラウンド（schema: golf, table: rounds）
 * @property id - ラウンドID（主キー）
 * @property played_at - プレイ日時（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Rounds = typeof rounds.$inferSelect;

/**
 * ラウンドとコースの中間テーブル（schema: golf, table: round_courses）
 * @property id - 中間テーブルID（主キー）
 * @property round_id - ラウンドID（Not Null）
 * @property course_id - コースID（Not Null）
 * @property order - ラウンド内のコースの順番（1 or 2）
 */
export type RoundCourses = typeof roundCourses.$inferSelect;

/**
 * スコア（schema: golf, table: scores）
 * @property id - スコアID（主キー）
 * @property round_id - ラウンドID（Not Null）
 * @property hole_id - ホールID（Not Null）
 * @property strokes - 打数（Not Null）
 * @property putters - パター数（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Scores = typeof scores.$inferSelect;

/**
 * ラウンドとコース情報を含むレスポンス型
 * @property course_ids - ラウンドでプレイしたコースのIDリスト
 * @property total_score - ラウンド合計打数（スコア未入力の場合はnull）
 * @property total_putters - ラウンド合計パット数（スコア未入力の場合はnull）
 */
export type RoundWithCourses = Rounds & {
	course_ids: number[];
	total_score: number | null;
	total_putters: number | null;
};

/**
 * ラウンド詳細情報の型
 */
export type RoundDetail = {
	id: number;
	played_at: Date;
	club: {
		id: number;
		name: string;
	};
	/** ラウンドに紐づく同伴者一覧 */
	companions: Companion[];
	courses: {
		id: number;
		name: string;
		holes: {
			id: number;
			hole_number: number;
			par: number;
			yards: number | null;
			strokes: number;
			putters: number;
			tee_shot_club: string | null;
			tee_shot_direction: string | null;
			tee_shot_result: string | null;
			ob: number | null;
			bunker: number | null;
			penalty: number | null;
		}[];
	}[];
};

/**
 * ゴルフサマリーのレスポンス型
 * @param best - ベストスコア情報（ラウンドがない場合はnull）
 * @param best.round_id - ラウンドID
 * @param best.played_at - プレイ日
 * @param best.club_name - ゴルフ場名
 * @param best.course_names - コース名（複数の場合はカンマ区切り）
 * @param best.total_strokes - 総ストローク数
 * @param best.total_putters - 総パット数
 * @param latest - 直近スコア情報（ラウンドがない場合はnull）
 * @param latest.round_id - ラウンドID
 * @param latest.played_at - プレイ日
 * @param latest.club_name - ゴルフ場名
 * @param latest.course_names - コース名（複数の場合はカンマ区切り）
 * @param latest.total_strokes - 総ストローク数
 * @param latest.total_putters - 総パット数
 * @param average_strokes - 平均スコア（ラウンドがない場合はnull）
 * @param average_putters - 平均パット数（ラウンドがない場合はnull）
 * @param round_count - 対象ラウンド数
 */
export type GolfSummary = {
	best: {
		round_id: number;
		played_at: Date;
		club_name: string;
		course_names: string;
		total_strokes: number;
		total_putters: number;
	} | null;
	latest: {
		round_id: number;
		played_at: Date;
		club_name: string;
		course_names: string;
		total_strokes: number;
		total_putters: number;
	} | null;
	average_strokes: number | null;
	average_putters: number | null;
	round_count: number;
};

/** 分析期間の絞り込みオプション */
export type AnalyticsPeriod =
	| "last_6_months"
	| "last_1_year"
	| "last_5_rounds"
	| "last_10_rounds"
	| "all";

/** ゴルフ分析レスポンス型 */
export type GolfAnalytics = {
	round_count: number;
	hole_count: number;
	/** 必須パラメータによる主要な分析 */
	primary: {
		avg_score: number | null;
		avg_putts: number | null;
		par_on_rate: number | null;
		bogey_on_rate: number | null;
		double_bogey_on_rate: number | null;
		one_two_putt_rate: number | null;
	};
	/** 任意入力パラメータによる詳細な分析 */
	detail: {
		avg_ob: number | null;
		avg_penalty: number | null;
		avg_bunker: number | null;
		fairway_hit_rate: number | null;
		fairway_data_count: number;
		clean_hit_rate: number | null;
		clean_hit_data_count: number;
		par3_on_rate: number | null;
		par3_data_count: number;
		direction_distribution: Record<string, number>;
		result_distribution: Record<string, number>;
	};
};

export type GolfAchievementItem = {
	id: string;
	label: string;
	description: string;
	detail: string | null;
	achieved_at: string | null;
	round_id: number | null;
	club_name: string | null;
	course_names: string | null;
};

export type GolfAchievementCategory = {
	id: string;
	label: string;
	hint: string;
	items: GolfAchievementItem[];
};

export type GolfAchievements = {
	categories: GolfAchievementCategory[];
};

/**
 * ラウンドごとのスコア情報
 * @param round_id - ラウンドID
 * @param played_at - プレイ日
 * @param club_name - ゴルフ場名
 * @param course_names - コース名（複数の場合はカンマ区切り）
 * @param total_strokes - 総ストローク数
 * @param total_putters - 総パット数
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
 * @param round_id - 登録されたラウンドID
 * @param played_at - 登録されたプレイ日時
 * @param club_id - 登録されたゴルフ場ID
 * @param course_ids - 登録されたコースIDのリスト
 * @param score_ids - 登録されたスコアIDのリスト
 */
export type RoundBulkCreateResult = {
	round_id: number;
	played_at: Date;
	club_id: number;
	course_ids: number[];
	score_ids: number[];
};

export type RoundBulkUpdateResult = RoundBulkCreateResult;

/**
 * マイクラブセット（schema: golf, table: my_clubs）
 * @property id - クラブID（主キー）
 * @property name - 表示名（例: ドライバー, 7番アイアン）
 * @property product_name - 製品名（例: AiSmoke, Vokey SM10）
 * @property club_number - 番手（例: 1W, 5I, SW, LW）
 * @property loft_angle - ロフト角（例: 22.0, 48.0）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type MyClubs = typeof myClubs.$inferSelect;
