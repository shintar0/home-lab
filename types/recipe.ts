import { histories, menus, stores } from "../db/schema/recipe.js";

/**
 * メニュー（schema: recipe, table: menus）
 * @property id - メニューID（主キー）
 * @property name - メニュー名（ユニーク, Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Menus = typeof menus.$inferSelect;

/**
 * 履歴（schema: recipe, table: histories）
 * @property id - 履歴ID（主キー）
 * @property menu_id - メニューID（Not Null）
 * @property ate_date - 食事日（Not Null）
 * @property meal_type - 食事タイプ（Not Null）
 * @property note - 備考
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Histories = typeof histories.$inferSelect;

/**
 * 店舗（schema: recipe, table: stores）
 * @property id - 店舗ID（主キー）
 * @property name - 店舗名（ユニーク, Not Null）
 * @property address - 住所
 * @property latitude - 緯度
 * @property longitude - 経度
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Stores = typeof stores.$inferSelect;

/**
 * ランダムおすすめメニューのレスポンス型
 * @property menu_id - メニューID
 * @property menu_name - メニュー名
 * @property last_ate_date - 最後に食べた日付（nullの場合は未食）
 * @property days_since_last_ate - 最後に食べてからの日数（nullの場合は未食）
 */
export type RandomRecommendation = {
	menu_id: number;
	menu_name: string;
	last_ate_date: string | null;
	days_since_last_ate: number | null;
} | null;
