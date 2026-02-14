import { and, between, eq, sql } from "drizzle-orm";
import { assets } from "../../../db/schema/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

type Assets = typeof assets.$inferSelect;

/**
 * [一覧取得] 全資産を取得
 * @param startYear 取得開始年
 * @param startMonth 取得開始月
 * @param endYear 取得終了年
 * @param endMonth 取得終了月
 * @param db Drizzle ORMのDBインスタンス
 */
export const getAssets = async (
	startYear: number,
	startMonth: number,
	endYear: number,
	endMonth: number,
	db: typeof import("../../db").db,
): Promise<Assets[]> => {
	// assetsのyear+monthでbetween検索
	const start = startYear * 100 + startMonth;
	const end = endYear * 100 + endMonth;
	return await db
		.select()
		.from(assets)
		.where(between(sql`${assets.year} * 100 + ${assets.month}`, start, end));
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
 * [作成・更新] 資産をupsert（year+monthで判定）
 */
export const upsertAsset = async (
	newAsset: Omit<Assets, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Assets> => {
	// 既存レコードをyear+monthで検索
	const existing = await db
		.select()
		.from(assets)
		.where(
			and(eq(assets.year, newAsset.year), eq(assets.month, newAsset.month)),
		)
		.limit(1);

	if (existing.length > 0) {
		// 更新
		const result = await db
			.update(assets)
			.set({
				...newAsset,
				updated_at: new Date(),
			})
			.where(eq(assets.id, existing[0].id))
			.returning();
		return result[0];
	}

	// 新規作成
	const result = await db.insert(assets).values(newAsset).returning();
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
