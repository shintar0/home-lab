import { eq } from "drizzle-orm";
import { assets } from "../../../db/schema/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

type Assets = typeof assets.$inferSelect;

/**
 * [一覧取得] 全資産を取得
 */
export const getAssets = async (
	db: typeof import("../../db").db,
): Promise<Assets[]> => {
	return await db.select().from(assets);
};

/**
 * [個別取得] IDで資産を取得
 */
export const getAssetById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<Assets> => {
	const result = await db
		.select()
		.from(assets)
		.where(eq(assets.id, id))
		.limit(1);
	const asset = result[0];
	if (!asset) {
		throw new NotFoundError(`Asset with ID ${id} not found.`);
	}
	return asset;
};

/**
 * [新規作成] 資産を新規作成
 */
export const createAsset = async (
	newAsset: Omit<Assets, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Assets> => {
	const result = await db.insert(assets).values(newAsset).returning();
	return result[0];
};

/**
 * [更新] 資産を更新
 */
export const updateAsset = async (
	id: number,
	newAsset: Omit<Assets, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Assets> => {
	const result = await db
		.update(assets)
		.set({
			...newAsset,
			updated_at: new Date(),
		})
		.where(eq(assets.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Asset with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 資産を削除
 */
export const deleteAsset = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db.delete(assets).where(eq(assets.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Asset with ID ${id} not found.`);
	}
};
