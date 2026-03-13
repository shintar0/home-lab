import type {
	Assets,
	Categories,
	CategoryGroups,
	ItemCategories,
	ItemCategoryWithDetail,
	MoneyRecords,
	MonthlyMemos,
} from "../../types/money";
import { request } from "./client";

/**
 * 資産情報の取得
 * 指定期間ごとの資産推移を取得するために使用
 *
 * @param params 期間指定（年・月）
 * @returns 資産情報の配列
 */
export const getAssets = async (params?: {
	start_year?: number;
	start_month?: number;
	end_year?: number;
	end_month?: number;
}): Promise<Assets[]> => {
	return request<Assets[]>("/money/assets", { params });
};

/**
 * 家計簿記録の取得
 * 収入・支出の詳細データを取得
 *
 * @param params 期間指定（年・月）
 * @returns 記録データの配列
 */
export const getRecords = async (params?: {
	start_year?: number;
	start_month?: number;
	end_year?: number;
	end_month?: number;
}): Promise<MoneyRecords[]> => {
	return request<MoneyRecords[]>("/money/records", { params });
};

/**
 * カテゴリグループの更新
 * @param id 更新対象のグループID
 * @param data 更新用データ
 * @returns 更新されたグループ情報
 */
export const updateCategoryGroup = async (
	id: number,
	data: Omit<CategoryGroups, "id" | "created_at" | "updated_at">,
): Promise<CategoryGroups> => {
	return request<CategoryGroups>(`/money/category-groups/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * カテゴリ一覧の取得
 *
 * @returns カテゴリ情報の配列
 */
export const getCategories = async (): Promise<Categories[]> => {
	return request<Categories[]>("/money/categories");
};

/**
 * カテゴリグループ一覧の取得
 *
 * @returns カテゴリグループ情報の配列
 */
export const getCategoryGroups = async (): Promise<CategoryGroups[]> => {
	return request<CategoryGroups[]>("/money/category-groups");
};

/**
 * カテゴリの作成
 * @param data カテゴリ作成用データ
 * @returns 作成されたカテゴリ情報
 */
export const createCategory = async (
	data: Omit<Categories, "id" | "created_at" | "updated_at">,
): Promise<Categories> => {
	return request<Categories>("/money/categories", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * カテゴリの更新
 * @param id　更新対象のカテゴリID
 * @param data 更新用データ
 * @returns 更新されたカテゴリ情報
 */
export const updateCategory = async (
	id: number,
	data: Omit<Categories, "id" | "created_at" | "updated_at">,
): Promise<Categories> => {
	return request<Categories>(`/money/categories/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * カテゴリの削除
 * @param id 削除対象のカテゴリID
 */
export const deleteCategory = async (id: number): Promise<void> => {
	return request<void>(`/money/categories/${id}`, {
		method: "DELETE",
	});
};

/**
 * 月次メモの取得
 *
 * @param params 期間指定（年・月）
 * @returns 月次メモの配列
 */
export const getMonthlyMemos = async (params?: {
	start_year?: number;
	start_month?: number;
	end_year?: number;
	end_month?: number;
}): Promise<MonthlyMemos[]> => {
	return request<MonthlyMemos[]>("/money/monthly-memos", { params });
};

/**
 * 品目カテゴリの取得
 * @param params クエリパラメータ
 * @param params.search 品目カテゴリ名の部分一致検索
 * @param params.category_id カテゴリIDでの絞り込み
 * @param params.limit 取得件数の上限
 * @returns 品目カテゴリの配列
 */
export const getItemCategories = async (params: {
	search: string | null | undefined;
	category_id: number | null | undefined;
	limit: number | null | undefined;
}): Promise<ItemCategoryWithDetail[]> => {
	return request<ItemCategoryWithDetail[]>("/money/item-categories", {
		params: {
			search: params.search ?? undefined,
			category_id: params.category_id ?? undefined,
			limit: params.limit ?? undefined,
		},
	});
};

export const createItemCategory = async (
	data: Omit<ItemCategories, "id" | "created_at" | "updated_at">,
): Promise<ItemCategories> => {
	return request<ItemCategories>("/money/item-categories", {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

export const updateItemCategory = async (
	id: number,
	data: Omit<ItemCategories, "id" | "created_at" | "updated_at">,
): Promise<ItemCategories> => {
	return request<ItemCategories>(`/money/item-categories/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

export const deleteItemCategory = async (id: number): Promise<void> => {
	return request<void>(`/money/item-categories/${id}`, {
		method: "DELETE",
	});
};

/**
 * 指定年月のロック状態を切り替える
 * @param year 年
 * @param month 月
 * @param locked ロック状態（1: ロック, 0: 解除）
 * @returns 更新された資産情報
 */
export const lockMonth = async (
	year: number,
	month: number,
	locked: number,
): Promise<Assets> => {
	return request<Assets>("/money/lock", {
		method: "PUT",
		body: JSON.stringify({ year, month, locked }),
	});
};
