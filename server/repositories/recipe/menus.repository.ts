import { eq } from "drizzle-orm";
import { menus } from "../../../db/schema/recipe.js";

type Menus = typeof menus.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface MenusRepository {
	findAll(): Promise<Menus[]>;
	findById(id: number): Promise<Menus | undefined>;
	create(
		values: Omit<Menus, "id" | "created_at" | "updated_at">,
	): Promise<Menus>;
	update(
		id: number,
		values: Omit<Menus, "id" | "created_at" | "updated_at">,
	): Promise<Menus | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createMenusRepository = (db: DbType): MenusRepository => ({
	findAll: async () => {
		return await db.select().from(menus);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(menus)
			.where(eq(menus.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(menus).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(menus)
			.set({ ...values, updated_at: new Date() })
			.where(eq(menus.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db
			.delete(menus)
			.where(eq(menus.id, id))
			.returning({ id: menus.id });
		return result.length > 0;
	},
});
