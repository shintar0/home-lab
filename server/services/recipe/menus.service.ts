import { eq } from "drizzle-orm";
import { menus } from "../../../db/schema/recipe.js";
import type { Menus } from "../../../types/recipe.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全レシピメニューを取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全レシピメニューの配列
 */
export const getRecipeMenus = async (
	db: typeof import("../../db.js").db,
): Promise<Menus[]> => {
	return await db.select().from(menus);
};

/**
 * [個別取得] IDでレシピメニューを取得
 * @param id レシピメニューID
 * @param db Drizzle ORMのDBインスタンス
 * @return レシピメニュー
 * @throws {NotFoundError} レシピメニューが見つからない場合
 */
export const getRecipeMenuById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Menus> => {
	const result = await db.select().from(menus).where(eq(menus.id, id)).limit(1);
	const menu = result[0];
	if (!menu) {
		throw new NotFoundError(`Recipe menu with ID ${id} not found.`);
	}
	return menu;
};

/**
 * [新規作成] レシピメニューを新規作成
 * @param newMenu
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたレシピメニュー
 */
export const createRecipeMenu = async (
	newMenu: Omit<Menus, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Menus> => {
	const result = await db.insert(menus).values(newMenu).returning();
	return result[0];
};

/**
 * [更新] レシピメニューを更新
 * @param id レシピメニューID
 * @param newMenu 更新するレシピメニュー
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたレシピメニュー
 */
export const updateRecipeMenu = async (
	id: number,
	newMenu: Omit<Menus, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Menus> => {
	const result = await db
		.update(menus)
		.set({
			name: newMenu.name,
			updated_at: new Date(),
		})
		.where(eq(menus.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Recipe menu with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] レシピメニューを削除
 * @param id レシピメニューID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} レシピメニューが見つからない場合
 */
export const deleteRecipeMenu = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(menus).where(eq(menus.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Recipe menu with ID ${id} not found.`);
	}
};
