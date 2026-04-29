import { asc, desc, eq } from "drizzle-orm";
import { categories } from "../../../db/schema/money.js";

type Categories = typeof categories.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** CategoriesRepository インターフェース */
export interface CategoriesRepository {
	findAll(): Promise<Categories[]>;
	findById(id: number): Promise<Categories | undefined>;
	create(
		values: Omit<Categories, "id" | "created_at" | "updated_at">,
	): Promise<Categories>;
	update(
		id: number,
		values: Omit<Categories, "id" | "created_at" | "updated_at">,
	): Promise<Categories | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った CategoriesRepository の実装 */
export const createCategoriesRepository = (
	db: DbType,
): CategoriesRepository => ({
	/** 全カテゴリを有効フラグ降順・名前昇順で取得 */
	findAll: async () => {
		return await db
			.select()
			.from(categories)
			.orderBy(desc(categories.enabled), asc(categories.name));
	},

	/** IDでカテゴリを検索 */
	findById: async (id) => {
		const result = await db
			.select()
			.from(categories)
			.where(eq(categories.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	/** カテゴリを新規作成 */
	create: async (values) => {
		const result = await db.insert(categories).values(values).returning();
		return result[0];
	},

	/** カテゴリを更新 */
	update: async (id, values) => {
		const result = await db
			.update(categories)
			.set({ ...values, updated_at: new Date() })
			.where(eq(categories.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	/** カテゴリを削除 */
	delete: async (id) => {
		const result = await db
			.delete(categories)
			.where(eq(categories.id, id))
			.returning({ id: categories.id });
		return result.length > 0;
	},
});
