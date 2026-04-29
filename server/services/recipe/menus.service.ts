import type { Menus } from "../../../types/recipe.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MenusRepository } from "../../repositories/recipe/menus.repository.js";

/** [一覧取得] 全レシピメニューを取得 */
export const getRecipeMenus = async (
	repo: MenusRepository,
): Promise<Menus[]> => {
	return await repo.findAll();
};

/** [個別取得] IDでレシピメニューを取得 */
export const getRecipeMenuById = async (
	id: number,
	repo: MenusRepository,
): Promise<Menus> => {
	const menu = await repo.findById(id);
	if (!menu) {
		throw new NotFoundError(`Recipe menu with ID ${id} not found.`);
	}
	return menu;
};

/** [新規作成] レシピメニューを新規作成 */
export const createRecipeMenu = async (
	newMenu: Omit<Menus, "id" | "created_at" | "updated_at">,
	repo: MenusRepository,
): Promise<Menus> => {
	return await repo.create(newMenu);
};

/** [更新] レシピメニューを更新 */
export const updateRecipeMenu = async (
	id: number,
	newMenu: Omit<Menus, "id" | "created_at" | "updated_at">,
	repo: MenusRepository,
): Promise<Menus> => {
	const result = await repo.update(id, newMenu);
	if (!result) {
		throw new NotFoundError(`Recipe menu with ID ${id} not found.`);
	}
	return result;
};

/** [削除] レシピメニューを削除 */
export const deleteRecipeMenu = async (
	id: number,
	repo: MenusRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Recipe menu with ID ${id} not found.`);
	}
};
