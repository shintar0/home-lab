import type { Bookmark } from "../../types/bookmark";
import { request } from "./client";

/** ブックマーク新規作成リクエスト */
export interface BookmarkCreateBody {
	url: string;
	tags?: string[] | null;
	/** 隠しブックマークとして作成するか（デフォルト: false） */
	hidden?: boolean;
	/** クライアント側で取得済みのタイトル（サーバー取得のフォールバック） */
	title?: string | null;
	/** クライアント側で取得済みのサムネイルURL（サーバー取得のフォールバック） */
	thumbnail_url?: string | null;
}

/** ブックマーク更新リクエスト（タイトル・サムネイル・タグ・hidden 編集可） */
export interface BookmarkUpdateBody {
	url: string;
	title?: string | null;
	thumbnail_url?: string | null;
	tags?: string[] | null;
	hidden?: boolean;
}

/** fetchMeta レスポンス */
export interface BookmarkMeta {
	title: string | null;
	thumbnail_url: string | null;
}

/**
 * ブックマーク一覧を取得
 * @param hidden true のとき隠しブックマークのみ取得
 */
export const getBookmarks = (hidden = false): Promise<Bookmark[]> =>
	request<Bookmark[]>("/bookmarks", {
		params: { hidden: String(hidden) },
	});

/**
 * ブックマークを1件取得
 * @param id ブックマークID
 */
export const getBookmarkById = (id: number): Promise<Bookmark> =>
	request<Bookmark>(`/bookmarks/${id}`);

/**
 * URLのOGPメタ情報を取得（タイトル・サムネイル自動取得）
 * @param url 対象URL
 */
export const fetchMeta = (url: string): Promise<BookmarkMeta> =>
	request<BookmarkMeta>("/bookmarks/fetch-meta", {
		params: { url },
	});

/**
 * ブックマークを新規作成
 * @param data ブックマークデータ
 */
export const createBookmark = (data: BookmarkCreateBody): Promise<Bookmark> =>
	request<Bookmark>("/bookmarks", {
		method: "POST",
		body: JSON.stringify(data),
	});

/**
 * ブックマークを更新
 * @param id ブックマークID
 * @param data 更新データ
 */
export const updateBookmark = (
	id: number,
	data: BookmarkUpdateBody,
): Promise<Bookmark> =>
	request<Bookmark>(`/bookmarks/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

/**
 * ブックマークを削除
 * @param id ブックマークID
 */
export const deleteBookmark = async (id: number): Promise<void> => {
	await request<void>(`/bookmarks/${id}`, { method: "DELETE" });
};
