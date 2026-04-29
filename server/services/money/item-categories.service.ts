import type {
	ItemCategories,
	ItemCategoryQueryParams,
	ItemCategoryWithDetail,
} from "../../../types/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ItemCategoriesRepository } from "../../repositories/money/item-categories.repository.js";

/** [一覧取得] 品目カテゴリの一覧を取得（カテゴリ名なども含む） */
export const getItemCategories = async (
	params: ItemCategoryQueryParams,
	repo: ItemCategoriesRepository,
): Promise<ItemCategoryWithDetail[]> => {
	return await repo.findAll(params);
};

/** [個別取得] IDで品目カテゴリを取得 */
export const getItemCategoryById = async (
	id: number,
	repo: ItemCategoriesRepository,
): Promise<ItemCategories> => {
	const itemCategory = await repo.findById(id);
	if (!itemCategory) {
		throw new NotFoundError(`Item category with ID ${id} not found.`);
	}
	return itemCategory;
};

/** [作成・更新] 品目カテゴリの作成または更新 */
export const upsertItemCategory = async (
	id: number | null,
	newItemCategory: Omit<ItemCategories, "id" | "created_at" | "updated_at">,
	repo: ItemCategoriesRepository,
): Promise<ItemCategories> => {
	return await repo.upsert(id, newItemCategory);
};

/** [削除] 品目カテゴリを削除 */
export const deleteItemCategory = async (
	id: number,
	repo: ItemCategoriesRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Item category with ID ${id} not found.`);
	}
};
