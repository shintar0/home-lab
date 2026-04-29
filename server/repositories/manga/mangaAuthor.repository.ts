import { eq } from "drizzle-orm";
import { mangaAuthors } from "../../../db/schema/manga.js";

type MangaAuthor = typeof mangaAuthors.$inferSelect;
type DbType = typeof import("../../db.js").db;

export interface MangaAuthorRepository {
	findAll(): Promise<MangaAuthor[]>;
	create(values: { name: string }): Promise<MangaAuthor>;
	delete(id: number): Promise<boolean>;
}

export const createMangaAuthorRepository = (
	db: DbType,
): MangaAuthorRepository => ({
	findAll: async () => {
		return await db.select().from(mangaAuthors).orderBy(mangaAuthors.name);
	},

	create: async (values) => {
		const result = await db.insert(mangaAuthors).values(values).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(mangaAuthors)
			.where(eq(mangaAuthors.id, id))
			.returning();
		return result.length > 0;
	},
});
