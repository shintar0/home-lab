import { eq } from "drizzle-orm";
import { children } from "../../../db/schema/growth.js";

type Children = typeof children.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface ChildrenRepository {
	findAll(): Promise<Children[]>;
	findById(id: number): Promise<Children | undefined>;
	create(
		values: Omit<Children, "id" | "created_at" | "updated_at">,
	): Promise<Children>;
	update(
		id: number,
		values: Omit<Children, "id" | "created_at" | "updated_at">,
	): Promise<Children | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createChildrenRepository = (db: DbType): ChildrenRepository => ({
	findAll: async () => {
		return await db.select().from(children);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(children)
			.where(eq(children.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(children).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(children)
			.set({ ...values, updated_at: new Date() })
			.where(eq(children.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db
			.delete(children)
			.where(eq(children.id, id))
			.returning({ id: children.id });
		return result.length > 0;
	},
});
