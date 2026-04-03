import {
	assets,
	categories,
	categoryGroups,
	itemCategories,
	monthlyMemos,
	records,
} from "../db/schema/money.js";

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
 * 品目カテゴリ（schema: money, table: item_categories）
 * @param id - 品目カテゴリID（主キー）
 * @param name - 品目カテゴリ名
 * @param category_id - カテゴリID（外部キー）
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type ItemCategories = typeof itemCategories.$inferSelect;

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

/**
 * 品目カテゴリのクエリパラメータ
 * @param search - 品目カテゴリ名の部分一致検索
 * @param category_id - カテゴリIDでの絞り込み
 * @param limit - 取得件数の上限
 */
export type ItemCategoryQueryParams = {
	search: string | null;
	category_id: number | null;
	limit: number | null;
};

/**
 * 品目カテゴリ一覧取得用のレコード
 * @param id - 品目カテゴリID（主キー）
 * @param name - 品目カテゴリ名
 * @param category_id - カテゴリID（外部キー）
 * @param category_name - カテゴリ名
 * @param category_group_id - カテゴリグループID（外部キー）
 * @param category_group_name - カテゴリグループ名
 * @param category_group_type - カテゴリグループ種別（"income" | "expense"）
 * @param category_group_color - カテゴリグループカラーコード
 * @param category_group_material_icon_name - カテゴリグループのマテリアルアイコン名
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type ItemCategoryWithDetail = ItemCategories & {
	category_name: string;
	category_group_id: number;
	category_group_name: string;
	category_group_type: "income" | "expense";
	category_group_color: string;
	category_group_material_icon_name: string;
};
