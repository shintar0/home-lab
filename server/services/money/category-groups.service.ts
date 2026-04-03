import { asc, eq } from "drizzle-orm";
import { categoryGroups } from "../../../db/schema/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

type CategoryGroups = typeof categoryGroups.$inferSelect;

/**
 * [一覧取得] 全カテゴリグループを取得
 */
export const getCategoryGroups = async (
	db: typeof import("../../db.js").db,
): Promise<CategoryGroups[]> => {
	// 名前昇順で並べる
	return await db
		.select()
		.from(categoryGroups)
		.orderBy(asc(categoryGroups.name));
};

/**
 * [個別取得] IDでカテゴリグループを取得
 */
export const getCategoryGroupById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<CategoryGroups> => {
	const result = await db
		.select()
		.from(categoryGroups)
		.where(eq(categoryGroups.id, id))
		.limit(1);
	const group = result[0];
	if (!group) {
		throw new NotFoundError(`Category group with ID ${id} not found.`);
	}
	return group;
};

/**
 * [新規作成] カテゴリグループを新規作成
 */
export const createCategoryGroup = async (
	newGroup: Omit<CategoryGroups, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<CategoryGroups> => {
	const result = await db.insert(categoryGroups).values(newGroup).returning();
	return result[0];
};

/**
 * [更新] カテゴリグループを更新
 */
export const updateCategoryGroup = async (
	id: number,
	newGroup: Omit<CategoryGroups, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<CategoryGroups> => {
	const result = await db
		.update(categoryGroups)
		.set({
			...newGroup,
			updated_at: new Date(),
		})
		.where(eq(categoryGroups.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Category group with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] カテゴリグループを削除
 */
export const deleteCategoryGroup = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(categoryGroups)
		.where(eq(categoryGroups.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Category group with ID ${id} not found.`);
	}
};
