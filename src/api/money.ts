import type {
	Assets,
	Categories,
	CategoryGroups,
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
