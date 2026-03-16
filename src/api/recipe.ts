import type {
	Histories,
	Menus,
	RandomRecommendation,
	Stores,
} from "../../types/recipe";
import { request } from "./client";

/**
 * レシピのランダムおすすめを取得
 * 過去1ヶ月以上履歴のないメニューからランダムに提案
 *
 * @returns おすすめメニュー情報
 */
export const getRecommendation = async (): Promise<RandomRecommendation> => {
	return request<RandomRecommendation>("/recipe/recommendation");
};

/**
 * メニュー一覧の取得
 *
 * @returns 登録済みメニューの配列
 */
export const getMenus = async (): Promise<Menus[]> => {
	return request<Menus[]>("/recipe/menus");
};

/**
 * メニューの新規登録
 * インクリメンタルサーチで見つからなかった場合に新規作成する
 *
 * @param data メニュー名
 * @returns 登録されたメニュー情報
 */
export const createMenu = async (
	data: Omit<Menus, "id" | "created_at" | "updated_at">,
): Promise<Menus> => {
	return request<Menus>("/recipe/menus", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 店舗一覧の取得
 *
 * @returns 登録済み店舗の配列
 */
export const getStores = async (): Promise<Stores[]> => {
	return request<Stores[]>("/recipe/stores");
};

/**
 * 店舗の新規登録
 * インクリメンタルサーチで見つからなかった場合に新規作成する
 *
 * @param data 店舗情報（名前、住所、座標）
 * @returns 登録された店舗情報
 */
export const createStore = async (
	data: Omit<Stores, "id" | "created_at" | "updated_at">,
): Promise<Stores> => {
	return request<Stores>("/recipe/stores", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 食事履歴の取得
 * 月ごとの履歴表示に使用
 *
 * @param params 期間指定（開始日、終了日）
 * @returns 食事履歴の配列
 */
export const getHistories = async (params?: {
	start_date?: string;
	end_date?: string;
}): Promise<Histories[]> => {
	return request<Histories[]>("/recipe/histories", { params });
};

/**
 * 食事履歴の新規登録
 *
 * @param data 履歴データ（日時、食事タイプ、メニューID、店舗IDなど）
 * @returns 登録された履歴情報
 */
export const createHistory = async (
	data: Omit<Histories, "id" | "created_at" | "updated_at">,
): Promise<Histories> => {
	return request<Histories>("/recipe/histories", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 食事履歴の削除
 *
 * @param id 削除対象の履歴ID
 */
export const deleteHistory = async (id: number): Promise<void> => {
	return request<void>(`/recipe/histories/${id}`, {
		method: "DELETE",
	});
};
