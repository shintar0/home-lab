import { and, eq } from "drizzle-orm";
import { movieMovieTags, movies, movieTags } from "../../../db/schema/movie.js";
import type { MovieMovieTag, MovieTag } from "../../../types/movie.js";

type DbType = typeof import("../../db.js").db;

export type FindMovieTagsOptions = {
	hidden: boolean;
	superSecret: boolean;
};

export interface MovieTagRepository {
	findAll(options: FindMovieTagsOptions): Promise<MovieTag[]>;
	create(name: string): Promise<MovieTag>;
	delete(id: number): Promise<boolean>;
	findByMovieId(movieId: number): Promise<MovieTag[]>;
	/** 既に紐付けが存在する場合は既存レコードを返す。新規の場合は作成して返す */
	attachToMovie(movieId: number, tagId: number): Promise<MovieMovieTag>;
	detachFromMovie(movieId: number, tagId: number): Promise<boolean>;
}

const buildVisibilityCondition = (hidden: boolean, superSecret: boolean) =>
	superSecret
		? eq(movies.super_secret, true)
		: hidden
			? eq(movies.hidden, true)
			: and(eq(movies.hidden, false), eq(movies.super_secret, false));

export const createMovieTagRepository = (db: DbType): MovieTagRepository => ({
	findAll: async ({ hidden, superSecret }) => {
		const visibilityCondition = buildVisibilityCondition(hidden, superSecret);
		const rows = await db
			.selectDistinct({ tag: movieTags })
			.from(movieTags)
			.innerJoin(movieMovieTags, eq(movieMovieTags.tag_id, movieTags.id))
			.innerJoin(movies, eq(movieMovieTags.movie_id, movies.id))
			.where(visibilityCondition)
			.orderBy(movieTags.name);
		return rows.map((r) => r.tag);
	},

	create: async (name) => {
		const result = await db.insert(movieTags).values({ name }).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(movieTags)
			.where(eq(movieTags.id, id))
			.returning();
		return result.length > 0;
	},

	findByMovieId: async (movieId) => {
		const rows = await db
			.select({ tag: movieTags })
			.from(movieMovieTags)
			.innerJoin(movieTags, eq(movieMovieTags.tag_id, movieTags.id))
			.where(eq(movieMovieTags.movie_id, movieId))
			.orderBy(movieTags.name);
		return rows.map((r) => r.tag);
	},

	attachToMovie: async (movieId, tagId) => {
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
	},

	detachFromMovie: async (movieId, tagId) => {
		const result = await db
			.delete(movieMovieTags)
			.where(
				and(
					eq(movieMovieTags.movie_id, movieId),
					eq(movieMovieTags.tag_id, tagId),
				),
			)
			.returning();
		return result.length > 0;
	},
});
