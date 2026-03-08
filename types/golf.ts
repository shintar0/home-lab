import {
	clubs,
	courses,
	distanceNotes,
	holes,
	myClubs,
	practiceNotes,
	roundCourses,
	rounds,
	scores,
} from "../db/schema/golf";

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

/**
 * 練習日記（schema: golf, table: practice_notes）
 * @property id - 日記ID（主キー）
 * @property title - タイトル
 * @property content - 本文（Markdown形式）
 * @property practiced_at - 練習日
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type PracticeNote = typeof practiceNotes.$inferSelect;

/**
 * 距離メモ（schema: golf, table: distance_notes）
 * @property id - メモID（主キー）
 * @property title - タイトル（例: 58°フルショット、冬場の補正）
 * @property yards - 目安の飛距離（ヤード）。距離が定まらない状況メモの場合はnull
 * @property content - 詳細メモ（打ち方の説明、状況の補足など）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type DistanceNote = typeof distanceNotes.$inferSelect;
