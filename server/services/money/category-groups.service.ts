import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CategoryGroupsRepository } from "../../repositories/money/category-groups.repository.js";

type CategoryGroups = Awaited<
	ReturnType<CategoryGroupsRepository["findAll"]>
>[number];

/** [一覧取得] 全カテゴリグループを取得 */
export const getCategoryGroups = async (
	repo: CategoryGroupsRepository,
): Promise<CategoryGroups[]> => {
	return await repo.findAll();
};

/** [個別取得] IDでカテゴリグループを取得 */
export const getCategoryGroupById = async (
	id: number,
	repo: CategoryGroupsRepository,
): Promise<CategoryGroups> => {
	const group = await repo.findById(id);
	if (!group) {
		throw new NotFoundError(`Category group with ID ${id} not found.`);
	}
	return group;
};

/** [新規作成] カテゴリグループを新規作成 */
export const createCategoryGroup = async (
	newGroup: Omit<CategoryGroups, "id" | "created_at" | "updated_at">,
	repo: CategoryGroupsRepository,
): Promise<CategoryGroups> => {
	return await repo.create(newGroup);
};

/** [更新] カテゴリグループを更新 */
export const updateCategoryGroup = async (
	id: number,
	newGroup: Omit<CategoryGroups, "id" | "created_at" | "updated_at">,
	repo: CategoryGroupsRepository,
): Promise<CategoryGroups> => {
	const result = await repo.update(id, newGroup);
	if (!result) {
		throw new NotFoundError(`Category group with ID ${id} not found.`);
	}
	return result;
};

/** [削除] カテゴリグループを削除 */
export const deleteCategoryGroup = async (
	id: number,
	repo: CategoryGroupsRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Category group with ID ${id} not found.`);
	}
};
