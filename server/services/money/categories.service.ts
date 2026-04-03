import { asc, desc, eq } from "drizzle-orm";
import { categories } from "../../../db/schema/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

type Categories = typeof categories.$inferSelect;

/**
 * [一覧取得] 全カテゴリを取得
 */
export const getCategories = async (
	db: typeof import("../../db.js").db,
): Promise<Categories[]> => {
	// enabled 降順（有効を先に）→ 名前昇順 で並べる
	return await db
		.select()
		.from(categories)
		.orderBy(desc(categories.enabled), asc(categories.name));
};

/**
 * [個別取得] IDでカテゴリを取得
 */
export const getCategoryById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Categories> => {
	const result = await db
		.select()
		.from(categories)
		.where(eq(categories.id, id))
		.limit(1);
	const category = result[0];
	if (!category) {
		throw new NotFoundError(`Category with ID ${id} not found.`);
	}
	return category;
};

/**
 * [新規作成] カテゴリを新規作成
 */
export const createCategory = async (
	newCategory: Omit<Categories, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Categories> => {
	const result = await db.insert(categories).values(newCategory).returning();
	return result[0];
};

/**
 * [更新] カテゴリを更新
 */
export const updateCategory = async (
	id: number,
	newCategory: Omit<Categories, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Categories> => {
	const result = await db
		.update(categories)
		.set({
			...newCategory,
			updated_at: new Date(),
		})
		.where(eq(categories.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Category with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] カテゴリを削除
 */
export const deleteCategory = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(categories)
		.where(eq(categories.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Category with ID ${id} not found.`);
	}
};
