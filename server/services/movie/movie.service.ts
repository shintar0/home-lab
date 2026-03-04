import { and, eq } from "drizzle-orm";
import { movies } from "../../../db/schema/movie.js";
import type { Movie, MovieDetail } from "../../../types/movie.js";
import type {
	MovieCreateInput,
	MovieUpdateInput,
} from "../../../validations/movie/movie.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { deleteObject, getPresignedUrl } from "../../lib/r2.js";

/**
 * [一覧取得] 動画一覧を作成日順で取得（hidden/super_secret フラグで表示コンテンツを切り替え）
 * @param hidden true のとき隠し動画のみ返す
 * @param superSecret true のときスーパーシークレット動画のみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns 動画の配列
 */
export const getMovies = async (
	hidden: boolean,
	superSecret: boolean,
	db: typeof import("../../db.js").db,
): Promise<Movie[]> => {
	// super_secret=true の場合はスーパーシークレット動画のみ、
	// hidden=true の場合は隠し動画のみ、それ以外は通常動画
	const condition = superSecret
		? eq(movies.super_secret, true)
		: hidden
			? eq(movies.hidden, true)
			: and(eq(movies.hidden, false), eq(movies.super_secret, false));
	return await db
		.select()
		.from(movies)
		.where(condition)
		.orderBy(movies.created_at);
};

/**
 * [1件取得] 動画を1件取得し、署名付き再生URLを生成して返す
 * @param id 動画ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 動画詳細（play_urlを含む）
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const getMovieById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<MovieDetail> => {
	const rows = await db.select().from(movies).where(eq(movies.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Movie with ID ${id} not found.`);
	}
	const movie = rows[0];

	// 再生用の署名付きURLを生成（有効期限2時間）
	const play_url = await getPresignedUrl(movie.r2_key, 7200);
	return { ...movie, play_url };
};

/**
 * [新規作成] 動画を新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された動画
 */
export const createMovie = async (
	body: MovieCreateInput,
	db: typeof import("../../db.js").db,
): Promise<Movie> => {
	const result = await db
		.insert(movies)
		.values({
			title: body.title,
			r2_key: body.r2_key,
			duration_sec: body.duration_sec ?? null,
			thumbnail_key: body.thumbnail_key ?? null,
			hidden: body.hidden ?? false,
			super_secret: body.super_secret ?? false,
		})
		.returning();
	return result[0];
};

/**
 * [更新] 動画のメタデータを更新
 * @param id 動画ID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された動画
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const updateMovie = async (
	id: number,
	body: MovieUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<Movie> => {
	const result = await db
		.update(movies)
		.set({ ...body, updated_at: new Date() })
		.where(eq(movies.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Movie with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 動画をDBから削除し、R2のファイルも即時削除する
 * @param id 動画ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const deleteMovie = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(movies).where(eq(movies.id, id)).returning();
	if (result.length === 0) {
		throw new NotFoundError(`Movie with ID ${id} not found.`);
	}
	// DBから削除後、R2のファイルを即時削除する
	await deleteObject(result[0].r2_key);
};
