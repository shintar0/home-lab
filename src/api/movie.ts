import type { Movie, MovieDetail } from "../../types/movie";
import { request } from "./client";

/** 動画登録リクエスト */
export interface MovieCreateBody {
	title: string;
	r2_key: string;
	duration_sec?: number | null;
	thumbnail_key?: string | null;
	/** 隠しフォルダに登録するか（デフォルト: false） */
	hidden?: boolean;
	/** スーパーシークレットフォルダに登録するか（デフォルト: false） */
	super_secret?: boolean;
}

/** 動画更新リクエスト */
export interface MovieUpdateBody {
	title?: string;
	r2_key?: string;
	duration_sec?: number | null;
	thumbnail_key?: string | null;
}

/** 動画一覧を取得（hidden=true のとき隠し動画のみ、superSecret=true のときスーパーシークレットのみ） */
export const getMovies = (
	hidden = false,
	superSecret = false,
): Promise<Movie[]> =>
	request<Movie[]>("/movie", {
		params: { hidden: String(hidden), super_secret: String(superSecret) },
	});

/** 動画詳細（play_urlを含む）を取得 */
export const getMovieById = (id: number): Promise<MovieDetail> =>
	request<MovieDetail>(`/movie/${id}`);

/** 動画を新規登録 */
export const createMovie = (body: MovieCreateBody): Promise<Movie> =>
	request<Movie>("/movie", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** 動画を更新 */
export const updateMovie = (
	id: number,
	body: MovieUpdateBody,
): Promise<Movie> =>
	request<Movie>(`/movie/${id}`, {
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
