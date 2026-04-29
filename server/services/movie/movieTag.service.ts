import type { MovieMovieTag, MovieTag } from "../../../types/movie.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	FindMovieTagsOptions,
	MovieTagRepository,
} from "../../repositories/movie/movieTag.repository.js";

/** [一覧取得] 表示モードに対応する動画に付いたタグのみを名前順で取得 */
export const getMovieTags = async (
	options: FindMovieTagsOptions,
	repo: MovieTagRepository,
): Promise<MovieTag[]> => {
	return repo.findAll(options);
};

/** [新規作成] 動画タグを新規作成 */
export const createMovieTag = async (
	name: string,
	repo: MovieTagRepository,
): Promise<MovieTag> => {
	return repo.create(name);
};

/** [削除] 動画タグを削除（関連する movie_tags も cascade で削除される） */
export const deleteMovieTag = async (
	id: number,
	repo: MovieTagRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Movie tag with ID ${id} not found.`);
	}
};

/** [動画別取得] 指定動画IDのタグ一覧を取得 */
export const getTagsByMovieId = async (
	movieId: number,
	repo: MovieTagRepository,
): Promise<MovieTag[]> => {
	return repo.findByMovieId(movieId);
};

/** [タグ付け] 動画にタグを付ける（既に付いている場合はそのまま返す） */
export const attachTagToMovie = async (
	movieId: number,
	tagId: number,
	repo: MovieTagRepository,
): Promise<MovieMovieTag> => {
	return repo.attachToMovie(movieId, tagId);
};

/** [タグ外し] 動画からタグを外す */
export const detachTagFromMovie = async (
	movieId: number,
	tagId: number,
	repo: MovieTagRepository,
): Promise<void> => {
	const deleted = await repo.detachFromMovie(movieId, tagId);
	if (!deleted) {
		throw new NotFoundError(
			`Movie tag relation movie_id=${movieId} tag_id=${tagId} not found.`,
		);
	}
};
