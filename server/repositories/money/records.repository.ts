import { and, between, eq, sql } from "drizzle-orm";
import { records } from "../../../db/schema/money.js";

type Records = typeof records.$inferSelect;
type DbType = typeof import("../../db.js").db;

export interface RecordsRepository {
	findByRange(start: number, end: number): Promise<Records[]>;
	findById(id: number): Promise<Records | null>;
	findByCriteria(
		year: number,
		month: number,
		categoryId: number,
	): Promise<Records | null>;
	create(
		values: Omit<Records, "id" | "created_at" | "updated_at">,
	): Promise<Records>;
	update(
		id: number,
		values: Omit<Records, "id" | "created_at" | "updated_at">,
	): Promise<Records>;
	delete(id: number): Promise<void>;
}

export const createRecordsRepository = (db: DbType): RecordsRepository => ({
	findByRange: async (start, end) => {
		return await db
			.select()
			.from(records)
			.where(
				between(
					sql`${records.year} * 100 + ${records.month}`,
					start,
					end,
				),
			);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(records)
			.where(eq(records.id, id))
			.limit(1);
		return result[0] ?? null;
	},

	findByCriteria: async (year, month, categoryId) => {
		const result = await db
			.select()
			.from(records)
			.where(
				and(
					eq(records.year, year),
					eq(records.month, month),
					eq(records.category_id, categoryId),
				),
			)
			.limit(1);
		return result[0] ?? null;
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
		return result[0];
	},

	delete: async (id) => {
		await db.delete(records).where(eq(records.id, id));
	},
});
