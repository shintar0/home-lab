import { eq } from "drizzle-orm";
import { stores } from "../../../db/schema/recipe.js";
import type { Stores } from "../../../types/recipe.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全店舗を取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全店舗の配列
 */
export const getRecipeStores = async (
	db: typeof import("../../db.js").db,
): Promise<Stores[]> => {
	return await db.select().from(stores);
};

/**
 * [個別取得] IDで店舗を取得
 * @param id 店舗ID
 * @param db Drizzle ORMのDBインスタンス
 * @return 店舗
 * @throws {NotFoundError} 店舗が見つからない場合
 */
export const getRecipeStoreById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Stores> => {
	const result = await db
		.select()
		.from(stores)
		.where(eq(stores.id, id))
		.limit(1);
	const store = result[0];
	if (!store) {
		throw new NotFoundError(`Recipe store with ID ${id} not found.`);
	}
	return store;
};

/**
 * [新規作成] 店舗を新規作成
 * @param newStore 新規作成する店舗データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された店舗
 */
export const createRecipeStore = async (
	newStore: Omit<Stores, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Stores> => {
	const result = await db.insert(stores).values(newStore).returning();
	return result[0];
};

/**
 * [更新] 店舗を更新
 * @param id 店舗ID
 * @param newStore 更新する店舗データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された店舗
 */
export const updateRecipeStore = async (
	id: number,
	newStore: Omit<Stores, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Stores> => {
	const result = await db
		.update(stores)
		.set({
			name: newStore.name,
			address: newStore.address,
			latitude: newStore.latitude,
			longitude: newStore.longitude,
			updated_at: new Date(),
		})
		.where(eq(stores.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Recipe store with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 店舗を削除
 * @param id 店舗ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 店舗が見つからない場合
 */
export const deleteRecipeStore = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(stores).where(eq(stores.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Recipe store with ID ${id} not found.`);
	}
};
