import {
	assets,
	categories,
	categoryGroups,
	monthlyMemos,
	records,
} from "../db/schema/money";

/**
 * カテゴリグループ（schema: money, table: category_groups）
 * @param id - カテゴリグループID（主キー）
 * @param name - カテゴリグループ名
 * @param type - カテゴリ種別（"income" | "expense"）
 * @param color - 16進数カラーコード（例: "#FF0000"）
 * @param material_icon_name - マテリアルアイコン名
 * @param enabled - 有効フラグ (1: 有効, 0: 無効)
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type CategoryGroups = typeof categoryGroups.$inferSelect;

/**
 * カテゴリ（schema: money, table: categories）
 * @param id - カテゴリID（主キー）
 * @param name - カテゴリ名
 * @param group_id - カテゴリグループID（外部キー）
 * @param enabled - 有効フラグ (1: 有効, 0: 無効)
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type Categories = typeof categories.$inferSelect;

/**
 * 記録（schema: money, table: records）
 * @param id - 記録ID（主キー）
 * @param category_id - カテゴリID（外部キー）
 * @param amount - 金額
 * @param year - 年
 * @param month - 月
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type MoneyRecords = typeof records.$inferSelect;

/**
 * 月間メモ（schema: money, table: monthly_memos）
 * @param id - 月間メモID（主キー）
 * @param year - 年
 * @param month - 月
 * @param memo - メモ内容
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type MonthlyMemos = typeof monthlyMemos.$inferSelect;

/**
 * 資産（schema: money, table: assets）
 * @param id - 資産ID（主キー）
 * @param year - 年
 * @param month - 月
 * @param cash - 現金
 * @param investment - 投資
 * @param points - ポイント
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type Assets = typeof assets.$inferSelect;
