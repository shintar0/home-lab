import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CategoriesRepository } from "../../repositories/money/categories.repository.js";

type Categories = Awaited<ReturnType<CategoriesRepository["findAll"]>>[number];

/** [一覧取得] 全カテゴリを取得 */
export const getCategories = async (
	repo: CategoriesRepository,
): Promise<Categories[]> => {
	return await repo.findAll();
};

/** [個別取得] IDでカテゴリを取得 */
export const getCategoryById = async (
	id: number,
	repo: CategoriesRepository,
): Promise<Categories> => {
	const category = await repo.findById(id);
	if (!category) {
		throw new NotFoundError(`Category with ID ${id} not found.`);
	}
	return category;
};

/** [新規作成] カテゴリを新規作成 */
export const createCategory = async (
	newCategory: Omit<Categories, "id" | "created_at" | "updated_at">,
	repo: CategoriesRepository,
): Promise<Categories> => {
	return await repo.create(newCategory);
};

/** [更新] カテゴリを更新 */
export const updateCategory = async (
	id: number,
	newCategory: Omit<Categories, "id" | "created_at" | "updated_at">,
	repo: CategoriesRepository,
): Promise<Categories> => {
	const result = await repo.update(id, newCategory);
	if (!result) {
		throw new NotFoundError(`Category with ID ${id} not found.`);
	}
	return result;
};

/** [削除] カテゴリを削除 */
export const deleteCategory = async (
	id: number,
	repo: CategoriesRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Category with ID ${id} not found.`);
	}
};
