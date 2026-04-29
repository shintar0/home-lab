import { eq } from "drizzle-orm";
import { mangaBooks, mangaBookThumbnails } from "../../../db/schema/manga.js";

type MangaBookThumbnail = typeof mangaBookThumbnails.$inferSelect;
type DbType = typeof import("../../db.js").db;

export interface MangaBookThumbnailRepository {
	findByBookId(bookId: number): Promise<MangaBookThumbnail | null>;
	bookExists(bookId: number): Promise<boolean>;
	upsert(bookId: number, thumbnail: string): Promise<MangaBookThumbnail>;
	delete(bookId: number): Promise<boolean>;
}

export const createMangaBookThumbnailRepository = (
	db: DbType,
): MangaBookThumbnailRepository => ({
	findByBookId: async (bookId) => {
		const result = await db
			.select()
			.from(mangaBookThumbnails)
			.where(eq(mangaBookThumbnails.book_id, bookId));
		return result[0] ?? null;
	},

	bookExists: async (bookId) => {
		const result = await db
			.select({ id: mangaBooks.id })
			.from(mangaBooks)
			.where(eq(mangaBooks.id, bookId))
			.limit(1);
		return result.length > 0;
	},

	upsert: async (bookId, thumbnail) => {
		const result = await db
			.insert(mangaBookThumbnails)
			.values({ book_id: bookId, thumbnail })
			.onConflictDoUpdate({
				target: mangaBookThumbnails.book_id,
				set: { thumbnail, updated_at: new Date() },
			})
			.returning();
		return result[0];
	},

	delete: async (bookId) => {
		const result = await db
			.delete(mangaBookThumbnails)
			.where(eq(mangaBookThumbnails.book_id, bookId))
			.returning();
		return result.length > 0;
	},
});
