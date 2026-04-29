import { and, eq, inArray } from "drizzle-orm";
import { movieMovieTags, movies, movieTags } from "../../../db/schema/movie.js";
import type { Movie, MovieTag } from "../../../types/movie.js";

type DbType = typeof import("../../db.js").db;

export type FindMoviesOptions = {
	hidden: boolean;
	superSecret: boolean;
	tagId?: number;
};

export type MovieValues = Omit<Movie, "id" | "created_at" | "updated_at">;
export type MovieUpdateValues = Partial<
	Omit<Movie, "id" | "created_at" | "updated_at">
>;

export interface MovieRepository {
	findAll(options: FindMoviesOptions): Promise<Movie[]>;
	findTagsByMovieIds(
		movieIds: number[],
	): Promise<{ movie_id: number; tag: MovieTag }[]>;
	findById(id: number): Promise<Movie | undefined>;
	create(values: MovieValues): Promise<Movie>;
	attachTags(movieId: number, tagIds: number[]): Promise<void>;
	findTagsByMovieId(movieId: number): Promise<MovieTag[]>;
	update(id: number, values: MovieUpdateValues): Promise<Movie | undefined>;
	/** 削除された動画レコード（r2_key取得用）を返す。存在しない場合は undefined */
	delete(id: number): Promise<Movie | undefined>;
}

const buildVisibilityCondition = (hidden: boolean, superSecret: boolean) =>
	superSecret
		? eq(movies.super_secret, true)
		: hidden
			? eq(movies.hidden, true)
			: and(eq(movies.hidden, false), eq(movies.super_secret, false));

export const createMovieRepository = (db: DbType): MovieRepository => ({
	findAll: async ({ hidden, superSecret, tagId }) => {
		const visibilityCondition = buildVisibilityCondition(hidden, superSecret);
		if (tagId !== undefined) {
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
			return joined.map((r) => r.movie);
		}
		return db
			.select()
			.from(movies)
			.where(visibilityCondition)
			.orderBy(movies.created_at);
	},

	findTagsByMovieIds: async (movieIds) => {
		if (movieIds.length === 0) return [];
		return db
			.select({ movie_id: movieMovieTags.movie_id, tag: movieTags })
			.from(movieMovieTags)
			.innerJoin(movieTags, eq(movieMovieTags.tag_id, movieTags.id))
			.where(inArray(movieMovieTags.movie_id, movieIds))
			.orderBy(movieTags.name);
	},

	findById: async (id) => {
		const rows = await db.select().from(movies).where(eq(movies.id, id));
		return rows[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(movies).values(values).returning();
		return result[0];
	},

	attachTags: async (movieId, tagIds) => {
		if (tagIds.length === 0) return;
		await db
			.insert(movieMovieTags)
			.values(tagIds.map((tagId) => ({ movie_id: movieId, tag_id: tagId })));
	},

	findTagsByMovieId: async (movieId) => {
		const rows = await db
			.select({ tag: movieTags })
			.from(movieMovieTags)
			.innerJoin(movieTags, eq(movieMovieTags.tag_id, movieTags.id))
			.where(eq(movieMovieTags.movie_id, movieId))
			.orderBy(movieTags.name);
		return rows.map((r) => r.tag);
	},

	update: async (id, values) => {
		const result = await db
			.update(movies)
			.set({ ...values, updated_at: new Date() })
			.where(eq(movies.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db.delete(movies).where(eq(movies.id, id)).returning();
		return result[0] ?? undefined;
	},
});
