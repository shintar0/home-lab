import type { BookmarkTag, BookmarkWithTags } from "../../types/bookmark";
import { request } from "./client";

/** ブックマーク新規作成リクエスト */
export interface BookmarkCreateBody {
	url: string;
	/** 付けるタグのID一覧（タグは事前に POST /bookmarks/tags で作成しておく） */
	tag_ids?: number[] | null;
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
	tag_ids?: number[] | null;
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
 * @param tagId 指定時はそのタグが付いたブックマークのみ取得
 */
export const getBookmarks = (
	hidden = false,
	tagId?: number,
): Promise<BookmarkWithTags[]> => {
	const params: Record<string, string> = { hidden: String(hidden) };
	if (tagId !== undefined) params.tag_id = String(tagId);
	return request<BookmarkWithTags[]>("/bookmarks", { params });
};

/**
 * ブックマークを1件取得
 * @param id ブックマークID
 */
export const getBookmarkById = (id: number): Promise<BookmarkWithTags> =>
	request<BookmarkWithTags>(`/bookmarks/${id}`);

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
export const createBookmark = (
	data: BookmarkCreateBody,
): Promise<BookmarkWithTags> =>
	request<BookmarkWithTags>("/bookmarks", {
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
): Promise<BookmarkWithTags> =>
	request<BookmarkWithTags>(`/bookmarks/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

/**
 * ブックマークを削除
 * @param id ブックマークID
 */
export const deleteBookmark = (id: number): Promise<void> =>
	request<void>(`/bookmarks/${id}`, { method: "DELETE" });

// ---- タグ操作 ----

/**
 * ブックマークタグ一覧を取得（表示モードで絞り込み）
 * @param hidden true のとき隠しブックマークに付いたタグのみ取得
 */
export const getBookmarkTags = (hidden = false): Promise<BookmarkTag[]> =>
	request<BookmarkTag[]>("/bookmarks/tags", {
		params: { hidden: String(hidden) },
	});

/** ブックマークタグを新規作成 */
export const createBookmarkTag = (name: string): Promise<BookmarkTag> =>
	request<BookmarkTag>("/bookmarks/tags", {
		method: "POST",
		body: JSON.stringify({ name }),
	});

/** ブックマークタグを削除 */
export const deleteBookmarkTag = (tagId: number): Promise<void> =>
	request<void>(`/bookmarks/tags/${tagId}`, { method: "DELETE" });

/** ブックマークにタグを付ける */
export const attachTagToBookmark = (
	bookmarkId: number,
	tagId: number,
): Promise<unknown> =>
	request<unknown>(`/bookmarks/${bookmarkId}/tags`, {
		method: "POST",
		body: JSON.stringify({ tag_id: tagId }),
	});

/** ブックマークからタグを外す */
export const detachTagFromBookmark = (
	bookmarkId: number,
	tagId: number,
): Promise<void> =>
	request<void>(`/bookmarks/${bookmarkId}/tags/${tagId}`, { method: "DELETE" });
