import { and, between, eq, sql } from "drizzle-orm";
import { monthlyMemos } from "../../../db/schema/money.js";

type MonthlyMemos = typeof monthlyMemos.$inferSelect;
type DbType = typeof import("../../db.js").db;

export interface MonthlyMemosRepository {
	findByRange(start: number, end: number): Promise<MonthlyMemos[]>;
	findById(id: number): Promise<MonthlyMemos | null>;
	findByYearMonth(
		year: number,
		month: number,
	): Promise<MonthlyMemos | null>;
	create(
		values: Omit<MonthlyMemos, "id" | "created_at" | "updated_at">,
	): Promise<MonthlyMemos>;
	update(
		id: number,
		values: Omit<MonthlyMemos, "id" | "created_at" | "updated_at">,
	): Promise<MonthlyMemos>;
	delete(id: number): Promise<void>;
}

export const createMonthlyMemosRepository = (
	db: DbType,
): MonthlyMemosRepository => ({
	findByRange: async (start, end) => {
		return await db
			.select()
			.from(monthlyMemos)
			.where(
				between(
					sql`${monthlyMemos.year} * 100 + ${monthlyMemos.month}`,
					start,
					end,
				),
			);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(monthlyMemos)
			.where(eq(monthlyMemos.id, id))
			.limit(1);
		return result[0] ?? null;
	},

	findByYearMonth: async (year, month) => {
		const result = await db
			.select()
			.from(monthlyMemos)
			.where(
				and(eq(monthlyMemos.year, year), eq(monthlyMemos.month, month)),
			)
			.limit(1);
		return result[0] ?? null;
	},

	create: async (values) => {
		const result = await db.insert(monthlyMemos).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(monthlyMemos)
			.set({ ...values, updated_at: new Date() })
			.where(eq(monthlyMemos.id, id))
			.returning();
		return result[0];
	},

	delete: async (id) => {
		await db.delete(monthlyMemos).where(eq(monthlyMemos.id, id));
	},
});
