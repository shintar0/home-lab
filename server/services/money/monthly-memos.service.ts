import { and, between, eq, sql } from "drizzle-orm";
import { monthlyMemos } from "../../../db/schema/money.js";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { isMonthLocked } from "./assets.service.js";

type MonthlyMemos = typeof monthlyMemos.$inferSelect;

/**
 * [一覧取得] 全月間メモを取得
 * @param startYear 取得開始年
 * @param startMonth 取得開始月
 * @param endYear 取得終了年
 * @param endMonth 取得終了月
 * @param db Drizzle ORMのDBインスタンス
 */
export const getMonthlyMemos = async (
	startYear: number,
	startMonth: number,
	endYear: number,
	endMonth: number,
	db: typeof import("../../db.js").db,
): Promise<MonthlyMemos[]> => {
	// monthlyMemosのyear+monthでbetween検索
	const start = startYear * 100 + startMonth;
	const end = endYear * 100 + endMonth;
	return await db
		.select()
		.from(monthlyMemos)
		.where(
			between(
				sql`${monthlyMemos.year} * 100 + ${monthlyMemos.month}`,
				start,
				end,
			),
		);
};

/**
 * [個別取得] IDで月間メモを取得
 */
export const getMonthlyMemoById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<MonthlyMemos> => {
	const result = await db
		.select()
		.from(monthlyMemos)
		.where(eq(monthlyMemos.id, id))
		.limit(1);
	const memo = result[0];
	if (!memo) {
		throw new NotFoundError(`Monthly memo with ID ${id} not found.`);
	}
	return memo;
};

/**
 * [作成・更新] 月間メモをupsert（year+monthで判定）
 */
export const upsertMonthlyMemo = async (
	newMemo: Omit<MonthlyMemos, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<MonthlyMemos> => {
	// ロックされている月は更新不可
	if (await isMonthLocked(newMemo.year, newMemo.month, db)) {
		throw new ForbiddenError("この月はロックされています。");
	}
	// 既存レコードをyear+monthで検索
	const existing = await db
		.select()
		.from(monthlyMemos)
		.where(
			and(
				eq(monthlyMemos.year, newMemo.year),
				eq(monthlyMemos.month, newMemo.month),
			),
		)
		.limit(1);

	if (existing.length > 0) {
		// 更新
		const result = await db
			.update(monthlyMemos)
			.set({
				...newMemo,
				updated_at: new Date(),
			})
			.where(eq(monthlyMemos.id, existing[0].id))
			.returning();
		return result[0];
	}

	// 新規作成
	const result = await db.insert(monthlyMemos).values(newMemo).returning();
	return result[0];
};

/**
 * [削除] 月間メモを削除
 */
export const deleteMonthlyMemo = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	// 削除前にロック確認
	const target = await db
		.select()
		.from(monthlyMemos)
		.where(eq(monthlyMemos.id, id))
		.limit(1);
	if (!target[0]) {
		throw new NotFoundError(`Monthly memo with ID ${id} not found.`);
	}
	if (await isMonthLocked(target[0].year, target[0].month, db)) {
		throw new ForbiddenError("この月はロックされています。");
	}
	await db.delete(monthlyMemos).where(eq(monthlyMemos.id, id));
};
