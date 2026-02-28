import type { Spot } from "../../types/spot";
import { request } from "./client";

export interface SpotBody {
	name: string;
	genre: Spot["genre"];
	tags?: string[] | null;
	lat?: number | null;
	lng?: number | null;
	address?: string | null;
	url?: string | null;
	memo?: string | null;
	visited: boolean;
	visited_date?: string | null;
	rating?: number | null;
}

export interface GetSpotsParams {
	genre?: Spot["genre"];
	visited?: boolean;
}

/**
 * スポット一覧を取得
 * @param params フィルタ条件（ジャンル・訪問済みフラグ）
 */
export const getSpots = (params?: GetSpotsParams): Promise<Spot[]> => {
	const query: Record<string, string> = {};
	if (params?.genre) query.genre = params.genre;
	if (params?.visited !== undefined) query.visited = String(params.visited);
	return request<Spot[]>("/spots", { params: query });
};

/**
 * スポットを1件取得
 * @param id スポットID
 */
export const getSpotById = (id: number): Promise<Spot> =>
	request<Spot>(`/spots/${id}`);

/**
 * スポットを新規作成
 * @param data スポットデータ
 */
export const createSpot = (data: SpotBody): Promise<Spot> =>
	request<Spot>("/spots", {
		method: "POST",
		body: JSON.stringify(data),
	});

/**
 * スポットを更新
 * @param id スポットID
 * @param data 更新データ
 */
export const updateSpot = (id: number, data: SpotBody): Promise<Spot> =>
	request<Spot>(`/spots/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

/**
 * スポットを削除
 * @param id スポットID
 */
export const deleteSpot = async (id: number): Promise<void> => {
	await request<void>(`/spots/${id}`, { method: "DELETE" });
};
