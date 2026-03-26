import type {
	MangaAuthor,
	MangaBook,
	MangaBookThumbnail,
	MangaCircle,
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
	/** 紐付ける作者ID */
	author_id?: number | null;
	/** 紐付けるサークルID */
	circle_id?: number | null;
	/** 紐付ける単行本ID */
	book_id?: number | null;
}

/** 漫画更新リクエスト */
export interface MangaUpdateBody {
	title?: string;
	r2_prefix?: string;
	page_count?: number;
	/** nullで紐づけ解除、省略で変更なし */
	author_id?: number | null;
	circle_id?: number | null;
	book_id?: number | null;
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

// ---- 作者操作 ----

/** 全作者一覧を取得 */
export const getMangaAuthors = (): Promise<MangaAuthor[]> =>
	request<MangaAuthor[]>("/manga/authors");

/** 作者を新規作成 */
export const createMangaAuthor = (name: string): Promise<MangaAuthor> =>
	request<MangaAuthor>("/manga/authors", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ name }),
	});

/** 作者を削除 */
export const deleteMangaAuthor = (id: number): Promise<void> =>
	request<void>(`/manga/authors/${id}`, { method: "DELETE" });

// ---- サークル操作 ----

/** 全サークル一覧を取得 */
export const getMangaCircles = (): Promise<MangaCircle[]> =>
	request<MangaCircle[]>("/manga/circles");

/** サークルを新規作成 */
export const createMangaCircle = (name: string): Promise<MangaCircle> =>
	request<MangaCircle>("/manga/circles", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ name }),
	});

/** サークルを削除 */
export const deleteMangaCircle = (id: number): Promise<void> =>
	request<void>(`/manga/circles/${id}`, { method: "DELETE" });

// ---- 単行本操作 ----

/** 全単行本一覧を取得 */
export const getMangaBooks = (): Promise<MangaBook[]> =>
	request<MangaBook[]>("/manga/books");

/** 単行本を新規作成 */
export const createMangaBook = (body: {
	name: string;
	author_id?: number;
	circle_id?: number;
}): Promise<MangaBook> =>
	request<MangaBook>("/manga/books", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** 単行本を削除 */
export const deleteMangaBook = (id: number): Promise<void> =>
	request<void>(`/manga/books/${id}`, { method: "DELETE" });

/** 単行本を更新（作者・サークル紐づけ変更用） */
export const updateMangaBook = (
	id: number,
	body: { name?: string; author_id?: number | null; circle_id?: number | null },
): Promise<MangaBook> =>
	request<MangaBook>(`/manga/books/${id}`, {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

// ---- 単行本サムネイル操作 ----

/** 単行本サムネイルを取得（未登録の場合は null） */
export const getMangaBookThumbnail = (
	bookId: number,
): Promise<MangaBookThumbnail | null> =>
	request<MangaBookThumbnail | null>(`/manga/books/${bookId}/thumbnail`);

/** 単行本サムネイルを登録・更新（base64画像を送信） */
export const upsertMangaBookThumbnail = (
	bookId: number,
	thumbnail: string,
): Promise<MangaBookThumbnail> =>
	request<MangaBookThumbnail>(`/manga/books/${bookId}/thumbnail`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ thumbnail }),
	});

/** 単行本サムネイルを削除 */
export const deleteMangaBookThumbnail = (bookId: number): Promise<void> =>
	request<void>(`/manga/books/${bookId}/thumbnail`, { method: "DELETE" });
