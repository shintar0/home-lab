import { eq } from "drizzle-orm";
import { monthlyMemos } from "../../../db/schema/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

type MonthlyMemos = typeof monthlyMemos.$inferSelect;

/**
 * [一覧取得] 全月間メモを取得
 */
export const getMonthlyMemos = async (
	db: typeof import("../../db").db,
): Promise<MonthlyMemos[]> => {
	return await db.select().from(monthlyMemos);
};

/**
 * [個別取得] IDで月間メモを取得
 */
export const getMonthlyMemoById = async (
	id: number,
	db: typeof import("../../db").db,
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
 * [新規作成] 月間メモを新規作成
 */
export const createMonthlyMemo = async (
	newMemo: Omit<MonthlyMemos, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<MonthlyMemos> => {
	const result = await db.insert(monthlyMemos).values(newMemo).returning();
	return result[0];
};

/**
 * [更新] 月間メモを更新
 */
export const updateMonthlyMemo = async (
	id: number,
	newMemo: Omit<MonthlyMemos, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<MonthlyMemos> => {
	const result = await db
		.update(monthlyMemos)
		.set({
			...newMemo,
			updated_at: new Date(),
		})
		.where(eq(monthlyMemos.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Monthly memo with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 月間メモを削除
 */
export const deleteMonthlyMemo = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db
		.delete(monthlyMemos)
		.where(eq(monthlyMemos.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Monthly memo with ID ${id} not found.`);
	}
};
