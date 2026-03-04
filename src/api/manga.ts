import type { Manga, MangaDetail } from "../../types/manga";
import { request } from "./client";

/** 漫画登録リクエスト */
export interface MangaCreateBody {
	title: string;
	r2_prefix: string;
	page_count: number;
	thumbnail_key?: string | null;
	/** 隠しフォルダに登録するか（デフォルト: false） */
	hidden?: boolean;
	/** スーパーシークレットフォルダに登録するか（デフォルト: false） */
	super_secret?: boolean;
}

/** 漫画更新リクエスト */
export interface MangaUpdateBody {
	title?: string;
	r2_prefix?: string;
	page_count?: number;
	thumbnail_key?: string | null;
}

/** 漫画一覧を取得（hidden=true のとき隠し漫画のみ，superSecret=true のときスーパーシークレットのみ） */
export const getMangas = (
	hidden = false,
	superSecret = false,
): Promise<Manga[]> =>
	request<Manga[]>("/manga", {
		params: { hidden: String(hidden), super_secret: String(superSecret) },
	});

/** 漫画詳細（page_urlsを含む）を取得 */
export const getMangaById = (id: number): Promise<MangaDetail> =>
	request<MangaDetail>(`/manga/${id}`);

/** 漫画を新規登録 */
export const createManga = (body: MangaCreateBody): Promise<Manga> =>
	request<Manga>("/manga", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** 漫画を更新 */
export const updateManga = (
	id: number,
	body: MangaUpdateBody,
): Promise<Manga> =>
	request<Manga>(`/manga/${id}`, {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** 漫画を削除 */
export const deleteManga = (id: number): Promise<void> =>
	request<void>(`/manga/${id}`, { method: "DELETE" });

/** 漫画アップロード用の署名付きPUT URL一覧を取得 */
export const presignMangaUpload = (
	r2_prefix: string,
	page_count: number,
): Promise<{ urls: string[] }> =>
	request<{ urls: string[] }>("/manga/presign", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ r2_prefix, page_count }),
	});
