import { and, eq } from "drizzle-orm";
import { dayGenres } from "../../../db/schema/anniversary.js";

type DayGenres = typeof dayGenres.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface DayGenresRepository {
	findByDayId(dayId: number): Promise<DayGenres[]>;
	create(
		values: Omit<DayGenres, "id" | "created_at" | "updated_at">,
	): Promise<DayGenres>;
	delete(id: number): Promise<boolean>;
	deleteByIds(dayId: number, genreId: number): Promise<boolean>;
	deleteByDayId(dayId: number): Promise<void>;
}

/** DrizzleORM を使った Repository の実装 */
export const createDayGenresRepository = (db: DbType): DayGenresRepository => ({
	findByDayId: async (dayId) => {
		return await db.select().from(dayGenres).where(eq(dayGenres.day_id, dayId));
	},

	create: async (values) => {
		const result = await db.insert(dayGenres).values(values).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(dayGenres)
			.where(eq(dayGenres.id, id))
			.returning();
		return result.length > 0;
	},

	deleteByIds: async (dayId, genreId) => {
		const result = await db
			.delete(dayGenres)
			.where(and(eq(dayGenres.day_id, dayId), eq(dayGenres.genre_id, genreId)))
			.returning();
		return result.length > 0;
	},

	deleteByDayId: async (dayId) => {
		await db.delete(dayGenres).where(eq(dayGenres.day_id, dayId));
	},
});
