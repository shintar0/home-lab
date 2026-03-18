import type {
	MovieDetail,
	MovieTag,
	MovieThumbnail,
	MovieWithTags,
} from "../../types/movie";
import { request } from "./client";

/** 動画登録リクエスト */
export interface MovieCreateBody {
	title: string;
	r2_key: string;
	duration_sec?: number | null;
	/** 隠しフォルダに登録するか（デフォルト: false） */
	hidden?: boolean;
	/** スーパーシークレットフォルダに登録するか（デフォルト: false） */
	super_secret?: boolean;
	/** 登録時に付与するタグIDの配列 */
	tag_ids?: number[];
}

/** 動画更新リクエスト */
export interface MovieUpdateBody {
	title?: string;
	r2_key?: string;
	duration_sec?: number | null;
}

/** 動画一覧を取得（hidden=true のとき隠し動画のみ、superSecret=true のときスーパーシークレットのみ、tag_id指定時はタグフィルタリング） */
export const getMovies = (
	hidden = false,
	superSecret = false,
	tagId?: number,
): Promise<MovieWithTags[]> => {
	const params: Record<string, string> = {
		hidden: String(hidden),
		super_secret: String(superSecret),
	};
	if (tagId !== undefined) {
		params.tag_id = String(tagId);
	}
	return request<MovieWithTags[]>("/movie", { params });
};

/** 動画詳細（play_urlを含む）を取得 */
export const getMovieById = (id: number): Promise<MovieDetail> =>
	request<MovieDetail>(`/movie/${id}`);

/** 動画を新規登録 */
export const createMovie = (body: MovieCreateBody): Promise<MovieWithTags> =>
	request<MovieWithTags>("/movie", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** 動画を更新 */
export const updateMovie = (
	id: number,
	body: MovieUpdateBody,
): Promise<MovieWithTags> =>
	request<MovieWithTags>(`/movie/${id}`, {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** 動画を削除 */
export const deleteMovie = (id: number): Promise<void> =>
	request<void>(`/movie/${id}`, { method: "DELETE" });

/** 動画アップロード用の署名付きPUT URLを取得 */
export const presignMovieUpload = (r2_key: string): Promise<{ url: string }> =>
	request<{ url: string }>("/movie/presign", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ r2_key }),
	});

// ---- タグ操作 ----

/** 全タグ一覧を取得（表示モードで絞り込み。通常/SECRET/SUPER SECRETのタグを混在させない） */
export const getMovieTags = (
	hidden = false,
	superSecret = false,
): Promise<MovieTag[]> =>
	request<MovieTag[]>("/movie/tags", {
		params: {
			hidden: String(hidden),
			super_secret: String(superSecret),
		},
	});

/** タグを新規作成 */
export const createMovieTag = (name: string): Promise<MovieTag> =>
	request<MovieTag>("/movie/tags", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ name }),
	});

/** タグを削除 */
export const deleteMovieTag = (tagId: number): Promise<void> =>
	request<void>(`/movie/tags/${tagId}`, { method: "DELETE" });

/** 動画にタグを付ける */
export const attachTagToMovie = (
	movieId: number,
	tagId: number,
): Promise<unknown> =>
	request<unknown>(`/movie/${movieId}/tags`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ tag_id: tagId }),
	});

/** 動画からタグを外す */
export const detachTagFromMovie = (
	movieId: number,
	tagId: number,
): Promise<void> =>
	request<void>(`/movie/${movieId}/tags/${tagId}`, { method: "DELETE" });

// ---- サムネイル操作 ----

/** 動画のサムネイルを取得 */
export const getMovieThumbnail = (movieId: number): Promise<MovieThumbnail> =>
	request<MovieThumbnail>(`/movie/${movieId}/thumbnail`);

/** 動画のサムネイルを生成・保存（指定秒のフレームをffmpegで抽出して320×180px WebP変換） */
export const upsertMovieThumbnail = (
	movieId: number,
	source_sec: number,
	crop_position: "pillarbox" | "letterbox",
): Promise<MovieThumbnail> =>
	request<MovieThumbnail>(`/movie/${movieId}/thumbnail`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ source_sec, crop_position }),
	});

/** 動画のサムネイルを削除 */
export const deleteMovieThumbnail = (movieId: number): Promise<void> =>
	request<void>(`/movie/${movieId}/thumbnail`, { method: "DELETE" });
