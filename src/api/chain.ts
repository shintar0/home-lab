import type { ChainStoreWithTags, ChainTag } from "../../types/chain";
import { request } from "./client";

export interface ChainStoreBody {
	name: string;
	domain?: string | null;
	tag_ids?: number[] | null;
}

export interface ChainTagBody {
	name: string;
}

// ---- チェーン店タグ ----

/**
 * チェーン店タグ一覧を取得
 */
export const getChainTags = (): Promise<ChainTag[]> =>
	request<ChainTag[]>("/chain/tags");

/**
 * チェーン店タグを新規作成
 * @param name タグ名
 */
export const createChainTag = (name: string): Promise<ChainTag> =>
	request<ChainTag>("/chain/tags", {
		method: "POST",
		body: JSON.stringify({ name }),
	});

/**
 * チェーン店タグを削除
 * @param id タグID
 */
export const deleteChainTag = async (id: number): Promise<void> => {
	await request<void>(`/chain/tags/${id}`, { method: "DELETE" });
};

// ---- チェーン店 ----

/**
 * チェーン店一覧を取得
 */
export const getChainStores = (): Promise<ChainStoreWithTags[]> =>
	request<ChainStoreWithTags[]>("/chain/stores");

/**
 * チェーン店を1件取得
 * @param id チェーン店ID
 */
export const getChainStoreById = (id: number): Promise<ChainStoreWithTags> =>
	request<ChainStoreWithTags>(`/chain/stores/${id}`);

/**
 * チェーン店を新規作成
 * @param data チェーン店データ
 */
export const createChainStore = (
	data: ChainStoreBody,
): Promise<ChainStoreWithTags> =>
	request<ChainStoreWithTags>("/chain/stores", {
		method: "POST",
		body: JSON.stringify(data),
	});

/**
 * チェーン店を更新
 * @param id チェーン店ID
 * @param data 更新データ
 */
export const updateChainStore = (
	id: number,
	data: ChainStoreBody,
): Promise<ChainStoreWithTags> =>
	request<ChainStoreWithTags>(`/chain/stores/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

/**
 * チェーン店を削除
 * @param id チェーン店ID
 */
export const deleteChainStore = async (id: number): Promise<void> => {
	await request<void>(`/chain/stores/${id}`, { method: "DELETE" });
};
