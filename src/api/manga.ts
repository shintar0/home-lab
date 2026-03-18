import type {
	MangaDetail,
	MangaTag,
	MangaThumbnail,
	MangaWithTags,
} from "../../types/manga";
import { request } from "./client";

/** 漫画登録リクエスト */
export interface MangaCreateBody {
	title: string;
	r2_prefix: string;
	page_count: number;
	/** 隠しフォルダに登録するか（デフォルト: false） */
	hidden?: boolean;
	/** スーパーシークレットフォルダに登録するか（デフォルト: false） */
	super_secret?: boolean;
	/** 登録時に付与するタグIDの配列 */
	tag_ids?: number[];
}

/** 漫画更新リクエスト */
export interface MangaUpdateBody {
	title?: string;
	r2_prefix?: string;
	page_count?: number;
}

/** 漫画一覧を取得（hidden=true のとき隠し漫画のみ，superSecret=true のときスーパーシークレットのみ、tag_id指定時はタグフィルタリング） */
export const getMangas = (
	hidden = false,
	superSecret = false,
	tagId?: number,
): Promise<MangaWithTags[]> => {
	const params: Record<string, string> = {
		hidden: String(hidden),
		super_secret: String(superSecret),
	};
	if (tagId !== undefined) {
		params.tag_id = String(tagId);
	}
	return request<MangaWithTags[]>("/manga", { params });
};

/** 漫画詳細（page_urlsを含む）を取得 */
export const getMangaById = (id: number): Promise<MangaDetail> =>
	request<MangaDetail>(`/manga/${id}`);

/** 漫画を新規登録 */
export const createManga = (body: MangaCreateBody): Promise<MangaWithTags> =>
	request<MangaWithTags>("/manga", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** 漫画を更新 */
export const updateManga = (
	id: number,
	body: MangaUpdateBody,
): Promise<MangaWithTags> =>
	request<MangaWithTags>(`/manga/${id}`, {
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

// ---- タグ操作 ----

/** 全タグ一覧を取得（表示モードで絞り込み。通常/SECRET/SUPER SECRETのタグを混在させない） */
export const getMangaTags = (
	hidden = false,
	superSecret = false,
): Promise<MangaTag[]> =>
	request<MangaTag[]>("/manga/tags", {
		params: {
			hidden: String(hidden),
			super_secret: String(superSecret),
		},
	});

/** タグを新規作成 */
export const createMangaTag = (name: string): Promise<MangaTag> =>
	request<MangaTag>("/manga/tags", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ name }),
	});

/** タグを削除 */
export const deleteMangaTag = (tagId: number): Promise<void> =>
	request<void>(`/manga/tags/${tagId}`, { method: "DELETE" });

/** 漫画にタグを付ける */
export const attachTagToManga = (
	mangaId: number,
	tagId: number,
): Promise<unknown> =>
	request<unknown>(`/manga/${mangaId}/tags`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ tag_id: tagId }),
	});

/** 漫画からタグを外す */
export const detachTagFromManga = (
	mangaId: number,
	tagId: number,
): Promise<void> =>
	request<void>(`/manga/${mangaId}/tags/${tagId}`, { method: "DELETE" });

// ---- サムネイル操作 ----

/** 漫画のサムネイルを取得 */
export const getMangaThumbnail = (mangaId: number): Promise<MangaThumbnail> =>
	request<MangaThumbnail>(`/manga/${mangaId}/thumbnail`);

/** 漫画のサムネイルを生成・保存（指定ページをR2から取得してWebP変換） */
export const upsertMangaThumbnail = (
	mangaId: number,
	source_page: number,
): Promise<MangaThumbnail> =>
	request<MangaThumbnail>(`/manga/${mangaId}/thumbnail`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ source_page }),
	});

/** 漫画のサムネイルを削除 */
export const deleteMangaThumbnail = (mangaId: number): Promise<void> =>
	request<void>(`/manga/${mangaId}/thumbnail`, { method: "DELETE" });
