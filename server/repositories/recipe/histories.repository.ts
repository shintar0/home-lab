import { between, desc, eq } from "drizzle-orm";
import { histories } from "../../../db/schema/recipe.js";

type Histories = typeof histories.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** findAll の引数型 */
export type FindHistoriesOptions = {
	startDate: string;
	endDate: string;
};

/** Repository インターフェース */
export interface HistoriesRepository {
	findAll(options: FindHistoriesOptions): Promise<Histories[]>;
	findById(id: number): Promise<Histories | undefined>;
	create(
		values: Omit<Histories, "id" | "created_at" | "updated_at">,
	): Promise<Histories>;
	update(
		id: number,
		values: Omit<Histories, "id" | "created_at" | "updated_at">,
	): Promise<Histories | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createHistoriesRepository = (db: DbType): HistoriesRepository => ({
	findAll: async ({ startDate, endDate }) => {
		// 食事日降順で返す（新しい食事日が先頭に来るよう）
		return await db
			.select()
			.from(histories)
			.where(between(histories.ate_date, startDate, endDate))
			.orderBy(desc(histories.ate_date));
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(histories)
			.where(eq(histories.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(histories).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(histories)
			.set({ ...values, updated_at: new Date() })
			.where(eq(histories.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db
			.delete(histories)
			.where(eq(histories.id, id))
			.returning({ id: histories.id });
		return result.length > 0;
	},
});
