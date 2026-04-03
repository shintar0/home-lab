import { and, between, eq, sql } from "drizzle-orm";
import { records } from "../../../db/schema/money.js";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { isMonthLocked } from "./assets.service.js";

type Records = typeof records.$inferSelect;

/**
 * [一覧取得] 全レコードを取得
 * @param startYear 取得開始年
 * @param startMonth 取得開始月
 * @param endYear 取得終了年
 * @param endMonth 取得終了月
 * @param db Drizzle ORMのDBインスタンス
 */
export const getRecords = async (
	startYear: number,
	startMonth: number,
	endYear: number,
	endMonth: number,
	db: typeof import("../../db.js").db,
): Promise<Records[]> => {
	// recordsのyear+monthでbetween検索
	return await db
		.select()
		.from(records)
		.where(
			between(
				sql`${records.year} * 100 + ${records.month}`,
				startYear * 100 + startMonth,
				endYear * 100 + endMonth,
			),
		);
};

/**
 * [個別取得] IDでレコードを取得
 */
export const getRecordById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Records> => {
	const result = await db
		.select()
		.from(records)
		.where(eq(records.id, id))
		.limit(1);
	const record = result[0];
	if (!record) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
	return record;
};

/**
 * [作成・更新] レコードをupsert（year+month+category_idで判定）
 */
export const upsertRecord = async (
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Records> => {
	// ロックされている月は更新不可
	if (await isMonthLocked(newRecord.year, newRecord.month, db)) {
		throw new ForbiddenError("この月はロックされています。");
	}
	// 既存レコードをyear+month+category_idで検索（カテゴリーごとに独立したレコード）
	const existing = await db
		.select()
		.from(records)
		.where(
			and(
				eq(records.year, newRecord.year),
				eq(records.month, newRecord.month),
				eq(records.category_id, newRecord.category_id),
			),
		)
		.limit(1);

	if (existing.length > 0) {
		// 更新
		const result = await db
			.update(records)
			.set({
				...newRecord,
				updated_at: new Date(),
			})
			.where(eq(records.id, existing[0].id))
			.returning();
		return result[0];
	}

	// 新規作成
	const result = await db.insert(records).values(newRecord).returning();
	return result[0];
};

/**
 * [削除] レコードを削除
 */
export const deleteRecord = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	// 削除前にロック確認
	const target = await db
		.select()
		.from(records)
		.where(eq(records.id, id))
		.limit(1);
	if (!target[0]) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
	if (await isMonthLocked(target[0].year, target[0].month, db)) {
		throw new ForbiddenError("この月はロックされています。");
	}
	await db.delete(records).where(eq(records.id, id));
};
