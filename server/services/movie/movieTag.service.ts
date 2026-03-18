import { and, eq } from "drizzle-orm";
import { movieMovieTags, movies, movieTags } from "../../../db/schema/movie.js";
import type { MovieMovieTag, MovieTag } from "../../../types/movie.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 表示モードに対応する動画に付いたタグのみを名前順で取得
 * 通常/SECRET/SUPER SECRETのタグを混在させないため、対応モードの動画に付いたタグのみ返わす
 * @param hidden true のとき隠し動画のタグのみ返す
 * @param superSecret true のときスーパーシークレット動画のタグのみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getMovieTags = async (
	hidden: boolean,
	superSecret: boolean,
	db: typeof import("../../db.js").db,
): Promise<MovieTag[]> => {
	const visibilityCondition = superSecret
		? eq(movies.super_secret, true)
		: hidden
			? eq(movies.hidden, true)
			: and(eq(movies.hidden, false), eq(movies.super_secret, false));

	const rows = await db
		.selectDistinct({ tag: movieTags })
		.from(movieTags)
		.innerJoin(movieMovieTags, eq(movieMovieTags.tag_id, movieTags.id))
		.innerJoin(movies, eq(movieMovieTags.movie_id, movies.id))
		.where(visibilityCondition)
		.orderBy(movieTags.name);
	return rows.map((r) => r.tag);
};

/**
 * [新規作成] 動画タグを新規作成
 * @param name タグ名
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたタグ
 */
export const createMovieTag = async (
	name: string,
	db: typeof import("../../db.js").db,
): Promise<MovieTag> => {
	const result = await db.insert(movieTags).values({ name }).returning();
	return result[0];
};

/**
 * [削除] 動画タグを削除（関連する movie_tags も cascade で削除される）
 * @param id タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteMovieTag = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(movieTags)
		.where(eq(movieTags.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Movie tag with ID ${id} not found.`);
	}
};

/**
 * [動画別取得] 指定動画IDのタグ一覧を取得
 * @param movieId 動画ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getTagsByMovieId = async (
	movieId: number,
	db: typeof import("../../db.js").db,
): Promise<MovieTag[]> => {
	const rows = await db
		.select({ tag: movieTags })
		.from(movieMovieTags)
		.innerJoin(movieTags, eq(movieMovieTags.tag_id, movieTags.id))
		.where(eq(movieMovieTags.movie_id, movieId))
		.orderBy(movieTags.name);
	return rows.map((r) => r.tag);
};

/**
 * [タグ付け] 動画にタグを付ける（既に付いている場合はそのまま返す）
 * @param movieId 動画ID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成またはすでに存在する紐付けレコード
 */
export const attachTagToMovie = async (
	movieId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<MovieMovieTag> => {
	// ON CONFLICT DO NOTHING で重複時は無視して既存レコードを返す
	const existing = await db
		.select()
		.from(movieMovieTags)
		.where(
			and(
				eq(movieMovieTags.movie_id, movieId),
				eq(movieMovieTags.tag_id, tagId),
			),
		)
		.limit(1);
	if (existing.length > 0) {
		return existing[0];
	}
	const result = await db
		.insert(movieMovieTags)
		.values({ movie_id: movieId, tag_id: tagId })
		.returning();
	return result[0];
};

/**
 * [タグ外し] 動画からタグを外す
 * @param movieId 動画ID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromMovie = async (
	movieId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(movieMovieTags)
		.where(
			and(
				eq(movieMovieTags.movie_id, movieId),
				eq(movieMovieTags.tag_id, tagId),
			),
		)
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(
			`Movie tag relation movie_id=${movieId} tag_id=${tagId} not found.`,
		);
	}
};
