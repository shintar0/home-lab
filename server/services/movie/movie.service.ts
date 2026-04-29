import type {
	Movie,
	MovieDetail,
	MovieWithTags,
} from "../../../types/movie.js";
import type {
	MovieCreateInput,
	MovieUpdateInput,
} from "../../../validations/movie/movie.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { deleteObject, getPresignedUrl } from "../../lib/r2.js";
import type {
	FindMoviesOptions,
	MovieRepository,
} from "../../repositories/movie/movie.repository.js";

/** [一覧取得] 動画一覧をタグ込みで取得（hidden/super_secret/tag_id でフィルタリング） */
export const getMovies = async (
	options: FindMoviesOptions,
	repo: MovieRepository,
): Promise<MovieWithTags[]> => {
	const movieRows = await repo.findAll(options);
	if (movieRows.length === 0) return [];

	const movieIds = movieRows.map((m) => m.id);
	const tagRows = await repo.findTagsByMovieIds(movieIds);

	const tagsByMovieId = new Map<number, (typeof tagRows)[number]["tag"][]>();
	for (const row of tagRows) {
		const list = tagsByMovieId.get(row.movie_id) ?? [];
		list.push(row.tag);
		tagsByMovieId.set(row.movie_id, list);
	}

	return movieRows.map((m) => ({ ...m, tags: tagsByMovieId.get(m.id) ?? [] }));
};

/**
 * [1件取得] 動画を1件取得し、署名付き再生URLを生成して返す
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const getMovieById = async (
	id: number,
	repo: MovieRepository,
): Promise<MovieDetail> => {
	const movie = await repo.findById(id);
	if (!movie) {
		throw new NotFoundError(`Movie with ID ${id} not found.`);
	}
	// 再生用の署名付きURLを生成（有効期限2時間）
	const play_url = await getPresignedUrl(
		movie.r2_key,
		7200,
		process.env.R2_MEDIA_BUCKET,
	);
	return { ...movie, play_url };
};

/** [新規作成] 動画を新規作成 */
export const createMovie = async (
	body: MovieCreateInput,
	repo: MovieRepository,
): Promise<MovieWithTags> => {
	const movie = await repo.create({
		title: body.title,
		r2_key: body.r2_key,
		duration_sec: body.duration_sec ?? null,
		hidden: body.hidden ?? false,
		super_secret: body.super_secret ?? false,
	});

	await repo.attachTags(movie.id, body.tag_ids);
	const tags =
		body.tag_ids.length > 0 ? await repo.findTagsByMovieId(movie.id) : [];
	return { ...movie, tags };
};

/**
 * [更新] 動画のメタデータを更新
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const updateMovie = async (
	id: number,
	body: MovieUpdateInput,
	repo: MovieRepository,
): Promise<Movie> => {
	const updated = await repo.update(id, body);
	if (!updated) {
		throw new NotFoundError(`Movie with ID ${id} not found.`);
	}
	return updated;
};

/**
 * [削除] 動画をDBから削除し、R2のファイルも即時削除する
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const deleteMovie = async (
	id: number,
	repo: MovieRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Movie with ID ${id} not found.`);
	}
	// DBから削除後、R2のファイルを即時削除する
	await deleteObject(deleted.r2_key, process.env.R2_MEDIA_BUCKET);
};
