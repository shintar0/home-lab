import { dayGenres, days, genres } from "../db/schema/anniversary.js";

/**
 * 記念日（schema: anniversary, table: day）
 * @property id - 記念日ID（主キー）
 * @property date - 記念日の日付（Not Null）
 * @property name - 記念日の名前（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Days = typeof days.$inferSelect;

/**
 * ジャンル（schema: anniversary, table: genre）
 * @property id - ジャンルID（主キー）
 * @property name - ジャンル名（ユニーク, Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Genres = typeof genres.$inferSelect;

/**
 * 記念日とジャンルの中間テーブル（schema: anniversary, table: day_genre）
 * @property id - ID（主キー）
 * @property day_id - 記念日ID（Not Null）
 * @property genre_id - ジャンルID（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type DayGenres = typeof dayGenres.$inferSelect;

/**
 * 記念日詳細（記念日＋紐付くジャンル一覧）
 * @property day - 記念日情報
 * @property genres - 紐付くジャンルの配列
 */
export type DayWithGenres = {
	day: Days;
	genres: Genres[];
};

/**
 * 直近の記念日アイテム（ジャンル付き＋開催日情報）
 * @property day - 記念日情報
 * @property genres - 紐付くジャンルの配列
 * @property upcoming_date - 今年または来年の直近開催日（YYYY-MM-DD）
 * @property days_until - 今日から何日後か（0は当日）
 */
export type NextAnniversaryItem = DayWithGenres & {
	upcoming_date: string;
	days_until: number;
};

/**
 * 直近の記念日一覧（近い順に最大3件、登録なしの場合は空配列）
 */
export type NextAnniversary = NextAnniversaryItem[];
