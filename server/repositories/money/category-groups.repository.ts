import { asc, eq } from "drizzle-orm";
import { categoryGroups } from "../../../db/schema/money.js";

type CategoryGroups = typeof categoryGroups.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** CategoryGroupsRepository インターフェース */
export interface CategoryGroupsRepository {
	findAll(): Promise<CategoryGroups[]>;
	findById(id: number): Promise<CategoryGroups | undefined>;
	create(
		values: Omit<CategoryGroups, "id" | "created_at" | "updated_at">,
	): Promise<CategoryGroups>;
	update(
		id: number,
		values: Omit<CategoryGroups, "id" | "created_at" | "updated_at">,
	): Promise<CategoryGroups | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った CategoryGroupsRepository の実装 */
export const createCategoryGroupsRepository = (
	db: DbType,
): CategoryGroupsRepository => ({
	/** 全カテゴリグループを名前昇順で取得 */
	findAll: async () => {
		return await db
			.select()
			.from(categoryGroups)
			.orderBy(asc(categoryGroups.name));
	},

	/** IDでカテゴリグループを検索 */
	findById: async (id) => {
		const result = await db
			.select()
			.from(categoryGroups)
			.where(eq(categoryGroups.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	/** カテゴリグループを新規作成 */
	create: async (values) => {
		const result = await db.insert(categoryGroups).values(values).returning();
		return result[0];
	},

	/** カテゴリグループを更新 */
	update: async (id, values) => {
		const result = await db
			.update(categoryGroups)
			.set({ ...values, updated_at: new Date() })
			.where(eq(categoryGroups.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	/** カテゴリグループを削除 */
	delete: async (id) => {
		const result = await db
			.delete(categoryGroups)
			.where(eq(categoryGroups.id, id))
			.returning({ id: categoryGroups.id });
		return result.length > 0;
	},
});
