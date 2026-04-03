import { and, between, eq, sql } from "drizzle-orm";
import { assets } from "../../../db/schema/money.js";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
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
	db: typeof import("../../db.js").db,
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
	db: typeof import("../../db.js").db,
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
	db: typeof import("../../db.js").db,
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
		// ロックされている月は更新不可
		if (existing[0].locked === 1) {
			throw new ForbiddenError("この月はロックされています。");
		}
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
	db: typeof import("../../db.js").db,
): Promise<void> => {
	// 削除前にロック確認
	const target = await db
		.select()
		.from(assets)
		.where(eq(assets.id, id))
		.limit(1);
	if (!target[0]) {
		throw new NotFoundError(`Asset with ID ${id} not found.`);
	}
	if (target[0].locked === 1) {
		throw new ForbiddenError("この月はロックされています。");
	}
	await db.delete(assets).where(eq(assets.id, id));
};

/**
 * [ロック確認] 指定年月がロックされているか確認
 */
export const isMonthLocked = async (
	year: number,
	month: number,
	db: typeof import("../../db.js").db,
): Promise<boolean> => {
	const result = await db
		.select({ locked: assets.locked })
		.from(assets)
		.where(and(eq(assets.year, year), eq(assets.month, month)))
		.limit(1);
	return result.length > 0 && result[0].locked === 1;
};

/**
 * [ロック切り替え] 指定年月のロック状態を切り替える
 * 資産レコードが未登録の場合は0で初期化して作成する
 */
export const lockMonth = async (
	year: number,
	month: number,
	locked: number,
	db: typeof import("../../db.js").db,
): Promise<Assets> => {
	const existing = await db
		.select()
		.from(assets)
		.where(and(eq(assets.year, year), eq(assets.month, month)))
		.limit(1);

	if (existing.length > 0) {
		const result = await db
			.update(assets)
			.set({ locked, updated_at: new Date() })
			.where(eq(assets.id, existing[0].id))
			.returning();
		return result[0];
	}

	// 資産未登録の月をロックする場合は0で初期化して作成
	const result = await db
		.insert(assets)
		.values({ year, month, cash: 0, investment: 0, points: 0, locked })
		.returning();
	return result[0];
};
