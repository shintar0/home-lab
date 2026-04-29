import { eq } from "drizzle-orm";
import { mangaBooks } from "../../../db/schema/manga.js";
import type {
	MangaBookCreateInput,
	MangaBookUpdateInput,
} from "../../../validations/manga/book.js";

type MangaBook = typeof mangaBooks.$inferSelect;
type DbType = typeof import("../../db.js").db;

export interface MangaBookRepository {
	findAll(): Promise<MangaBook[]>;
	create(values: MangaBookCreateInput): Promise<MangaBook>;
	update(id: number, values: MangaBookUpdateInput): Promise<MangaBook | null>;
	delete(id: number): Promise<boolean>;
	findById(id: number): Promise<MangaBook | null>;
}

export const createMangaBookRepository = (db: DbType): MangaBookRepository => ({
	findAll: async () => {
		return await db.select().from(mangaBooks).orderBy(mangaBooks.name);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(mangaBooks)
			.where(eq(mangaBooks.id, id))
			.limit(1);
		return result[0] ?? null;
	},

	create: async (values) => {
		const result = await db
			.insert(mangaBooks)
			.values({
				name: values.name,
				author_id: values.author_id ?? null,
				circle_id: values.circle_id ?? null,
			})
			.returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(mangaBooks)
			.set({ ...values, updated_at: new Date() })
			.where(eq(mangaBooks.id, id))
			.returning();
		return result[0] ?? null;
	},

	delete: async (id) => {
		const result = await db
			.delete(mangaBooks)
			.where(eq(mangaBooks.id, id))
			.returning();
		return result.length > 0;
	},
});
