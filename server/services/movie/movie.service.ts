import { and, eq, inArray } from "drizzle-orm";
import { movieMovieTags, movies, movieTags } from "../../../db/schema/movie.js";
import type {
	Movie,
	MovieDetail,
	MovieTag,
	MovieWithTags,
} from "../../../types/movie.js";
import type {
	MovieCreateInput,
	MovieUpdateInput,
} from "../../../validations/movie/movie.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { deleteObject, getPresignedUrl } from "../../lib/r2.js";

/**
 * [一覧取得] 動画一覧をタグ込みで取得（hidden/super_secret/tag_id でフィルタリング）
 * @param hidden true のとき隠し動画のみ返す
 * @param superSecret true のときスーパーシークレット動画のみ返す
 * @param tagId 指定時はそのタグが付いた動画のみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグ付き動画の配列
 */
export const getMovies = async (
	hidden: boolean,
	superSecret: boolean,
	db: typeof import("../../db.js").db,
	tagId?: number,
): Promise<MovieWithTags[]> => {
	// super_secret=true の場合はスーパーシークレット動画のみ、
	// hidden=true の場合は隠し動画のみ、それ以外は通常動画
	const visibilityCondition = superSecret
		? eq(movies.super_secret, true)
		: hidden
			? eq(movies.hidden, true)
			: and(eq(movies.hidden, false), eq(movies.super_secret, false));

	let movieRows: Movie[];
	if (tagId !== undefined) {
		// タグIDでフィルタリング：movie_tags との INNER JOIN で絞り込む
		const joined = await db
			.selectDistinct({ movie: movies })
			.from(movies)
			.innerJoin(
				movieMovieTags,
				and(
					eq(movieMovieTags.movie_id, movies.id),
					eq(movieMovieTags.tag_id, tagId),
				),
			)
			.where(visibilityCondition)
			.orderBy(movies.created_at);
		movieRows = joined.map((r) => r.movie);
	} else {
		movieRows = await db
			.select()
			.from(movies)
			.where(visibilityCondition)
			.orderBy(movies.created_at);
	}

	if (movieRows.length === 0) {
		return [];
	}

	// 取得した動画に紐づくタグを一括取得してマージする
	const movieIds = movieRows.map((m) => m.id);
	const tagRows = await db
		.select({
			movie_id: movieMovieTags.movie_id,
			tag: movieTags,
		})
		.from(movieMovieTags)
		.innerJoin(movieTags, eq(movieMovieTags.tag_id, movieTags.id))
		.where(inArray(movieMovieTags.movie_id, movieIds))
		.orderBy(movieTags.name);

	// movie_id をキーにタグをグループ化する
	const tagsByMovieId = new Map<number, MovieTag[]>();
	for (const row of tagRows) {
		const list = tagsByMovieId.get(row.movie_id) ?? [];
		list.push(row.tag);
		tagsByMovieId.set(row.movie_id, list);
	}

	return movieRows.map((m) => ({
		...m,
		tags: tagsByMovieId.get(m.id) ?? [],
	}));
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
	const play_url = await getPresignedUrl(
		movie.r2_key,
		7200,
		process.env.R2_MEDIA_BUCKET,
	);
	return { ...movie, play_url };
};

/**
 * [新規作成] 動画を新規作成
 * @param body リクエストボディ（tag_idsが含まれる場合はタグも紐付ける）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された動画（タグ情報含む）
 */
export const createMovie = async (
	body: MovieCreateInput,
	db: typeof import("../../db.js").db,
): Promise<MovieWithTags> => {
	const result = await db
		.insert(movies)
		.values({
			title: body.title,
			r2_key: body.r2_key,
			duration_sec: body.duration_sec ?? null,
			hidden: body.hidden ?? false,
			super_secret: body.super_secret ?? false,
		})
		.returning();
	const movie = result[0];

	// 指定されたタグを動画に紐付ける
	if (body.tag_ids.length > 0) {
		await db
			.insert(movieMovieTags)
			.values(
				body.tag_ids.map((tagId) => ({ movie_id: movie.id, tag_id: tagId })),
			);
	}

	// 紐付けたタグを取得して返す
	const tags =
		body.tag_ids.length > 0
			? await db
					.select({ tag: movieTags })
					.from(movieMovieTags)
					.innerJoin(movieTags, eq(movieMovieTags.tag_id, movieTags.id))
					.where(eq(movieMovieTags.movie_id, movie.id))
					.orderBy(movieTags.name)
					.then((rows) => rows.map((r) => r.tag))
			: [];

	return { ...movie, tags };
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
	await deleteObject(result[0].r2_key, process.env.R2_MEDIA_BUCKET);
};
