import { eq } from "drizzle-orm";
import { mangas, mangaThumbnails } from "../../../db/schema/manga.js";

type MangaThumbnail = typeof mangaThumbnails.$inferSelect;
type Manga = typeof mangas.$inferSelect;
type DbType = typeof import("../../db.js").db;

export interface MangaThumbnailRepository {
	findByMangaId(mangaId: number): Promise<MangaThumbnail | null>;
	findMangaById(mangaId: number): Promise<Manga | null>;
	upsert(
		mangaId: number,
		thumbnail: string,
		sourcePage: number,
	): Promise<MangaThumbnail>;
	delete(mangaId: number): Promise<boolean>;
}

export const createMangaThumbnailRepository = (
	db: DbType,
): MangaThumbnailRepository => ({
	findByMangaId: async (mangaId) => {
		const result = await db
			.select()
			.from(mangaThumbnails)
			.where(eq(mangaThumbnails.manga_id, mangaId));
		return result[0] ?? null;
	},

	findMangaById: async (mangaId) => {
		const result = await db
			.select()
			.from(mangas)
			.where(eq(mangas.id, mangaId));
		return result[0] ?? null;
	},

	upsert: async (mangaId, thumbnail, sourcePage) => {
		const result = await db
			.insert(mangaThumbnails)
			.values({ manga_id: mangaId, thumbnail, source_page: sourcePage })
			.onConflictDoUpdate({
				target: mangaThumbnails.manga_id,
				set: { thumbnail, source_page: sourcePage, updated_at: new Date() },
			})
			.returning();
		return result[0];
	},

	delete: async (mangaId) => {
		const result = await db
			.delete(mangaThumbnails)
			.where(eq(mangaThumbnails.manga_id, mangaId))
			.returning();
		return result.length > 0;
	},
});
