import { eq } from "drizzle-orm";
import { genres } from "../../../db/schema/anniversary.js";

type Genres = typeof genres.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface GenresRepository {
	findAll(): Promise<Genres[]>;
	findById(id: number): Promise<Genres | undefined>;
	create(
		values: Omit<Genres, "id" | "created_at" | "updated_at">,
	): Promise<Genres>;
	update(
		id: number,
		values: Omit<Genres, "id" | "created_at" | "updated_at">,
	): Promise<Genres | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createGenresRepository = (db: DbType): GenresRepository => ({
	findAll: async () => {
		return await db.select().from(genres).orderBy(genres.name);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(genres)
			.where(eq(genres.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(genres).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(genres)
			.set({ name: values.name, updated_at: new Date() })
			.where(eq(genres.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db.delete(genres).where(eq(genres.id, id)).returning();
		return result.length > 0;
	},
});
