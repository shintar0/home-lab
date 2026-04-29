import { eq } from "drizzle-orm";
import { records } from "../../../db/schema/growth.js";

type Records = typeof records.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** findAll の引数型 */
export type FindRecordsOptions = {
	childId?: number;
};

/** Repository インターフェース */
export interface RecordsRepository {
	findAll(options: FindRecordsOptions): Promise<Records[]>;
	findById(id: number): Promise<Records | undefined>;
	create(
		values: Omit<Records, "id" | "created_at" | "updated_at">,
	): Promise<Records>;
	update(
		id: number,
		values: Omit<Records, "id" | "created_at" | "updated_at">,
	): Promise<Records | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createRecordsRepository = (db: DbType): RecordsRepository => ({
	findAll: async ({ childId }) => {
		if (childId !== undefined) {
			return await db
				.select()
				.from(records)
				.where(eq(records.child_id, childId));
		}
		return await db.select().from(records);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(records)
			.where(eq(records.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(records).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(records)
			.set({ ...values, updated_at: new Date() })
			.where(eq(records.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db
			.delete(records)
			.where(eq(records.id, id))
			.returning({ id: records.id });
		return result.length > 0;
	},
});
