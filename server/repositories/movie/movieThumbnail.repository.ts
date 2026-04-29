import { eq } from "drizzle-orm";
import { movies, movieThumbnails } from "../../../db/schema/movie.js";
import type { Movie, MovieThumbnail } from "../../../types/movie.js";

type DbType = typeof import("../../db.js").db;

export type MovieThumbnailValues = {
	movie_id: number;
	thumbnail: string;
	source_sec: number;
	crop_position: string;
};

export interface MovieThumbnailRepository {
	findByMovieId(movieId: number): Promise<MovieThumbnail | undefined>;
	/** サムネイル生成前の動画存在確認・r2_key取得用 */
	findMovieById(movieId: number): Promise<Movie | undefined>;
	upsert(values: MovieThumbnailValues): Promise<MovieThumbnail>;
	deleteByMovieId(movieId: number): Promise<boolean>;
}

export const createMovieThumbnailRepository = (
	db: DbType,
): MovieThumbnailRepository => ({
	findByMovieId: async (movieId) => {
		const rows = await db
			.select()
			.from(movieThumbnails)
			.where(eq(movieThumbnails.movie_id, movieId));
		return rows[0] ?? undefined;
	},

	findMovieById: async (movieId) => {
		const rows = await db.select().from(movies).where(eq(movies.id, movieId));
		return rows[0] ?? undefined;
	},

	upsert: async (values) => {
		const result = await db
			.insert(movieThumbnails)
			.values(values)
			.onConflictDoUpdate({
				target: movieThumbnails.movie_id,
				set: {
					thumbnail: values.thumbnail,
					source_sec: values.source_sec,
					crop_position: values.crop_position,
					updated_at: new Date(),
				},
			})
			.returning();
		return result[0];
	},

	deleteByMovieId: async (movieId) => {
		const result = await db
			.delete(movieThumbnails)
			.where(eq(movieThumbnails.movie_id, movieId))
			.returning();
		return result.length > 0;
	},
});
