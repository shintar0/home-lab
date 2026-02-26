import type {
	Children,
	GetStandardGrowthDataQuery,
	Records,
	StandardGrowthData,
} from "../../types/growth";
import { request } from "./client";

/**
 * 子供一覧の取得
 *
 * @returns 登録されている子供情報の配列
 */
export const getChildren = async (): Promise<Children[]> => {
	return request<Children[]>("/growth/children");
};

/**
 * 子供の新規登録
 *
 * @param data 登録する子供の情報（名前、生年月日、性別）
 * @returns 登録された子供の情報
 */
export const createChild = async (
	data: Omit<Children, "id" | "created_at" | "updated_at">,
): Promise<Children> => {
	return request<Children>("/growth/children", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 子供情報の更新
 */
export const updateChild = async (
	id: number,
	data: Partial<Pick<Children, "name" | "birth_date" | "sex">>,
): Promise<Children> => {
	return request<Children>(`/growth/children/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * 子供の削除
 */
export const deleteChild = async (id: number): Promise<void> => {
	return request<void>(`/growth/children/${id}`, {
		method: "DELETE",
	});
};

/**
 * 成長記録の取得
 *
 * @param params フィルタリング条件（子供ID）
 * @returns 成長記録の配列
 */
export const getRecords = async (params?: {
	child_id?: number;
}): Promise<Records[]> => {
	return request<Records[]>("/growth/records", { params });
};

/**
 * 成長記録の新規登録
 *
 * @param data 登録する記録データ（子供ID、日時、身長、体重）
 * @returns 登録された記録データ
 */
export const createRecord = async (
	data: Omit<Records, "id" | "created_at" | "updated_at">,
): Promise<Records> => {
	return request<Records>("/growth/records", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 標準発育値の取得
 *
 * @param params フィルタリング条件（性別）
 * @returns 標準発育値の配列
 */
export const getStandardGrowthData = async (
	params?: GetStandardGrowthDataQuery,
): Promise<StandardGrowthData[]> => {
	return request<StandardGrowthData[]>("/growth/standard-growth-data", {
		params: params as Record<string, string | undefined>,
	});
};
