import { eq } from "drizzle-orm";
import { mangaCircles } from "../../../db/schema/manga.js";

type MangaCircle = typeof mangaCircles.$inferSelect;
type DbType = typeof import("../../db.js").db;

export interface MangaCircleRepository {
	findAll(): Promise<MangaCircle[]>;
	create(values: { name: string }): Promise<MangaCircle>;
	delete(id: number): Promise<boolean>;
}

export const createMangaCircleRepository = (
	db: DbType,
): MangaCircleRepository => ({
	findAll: async () => {
		return await db.select().from(mangaCircles).orderBy(mangaCircles.name);
	},

	create: async (values) => {
		const result = await db.insert(mangaCircles).values(values).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(mangaCircles)
			.where(eq(mangaCircles.id, id))
			.returning();
		return result.length > 0;
	},
});
