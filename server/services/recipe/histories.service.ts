import { between, eq } from "drizzle-orm";
import { Histories, histories } from "../../../db/schema/recipe.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全履歴を取得（期間絞り込み可能）
 * @param startDate 取得開始日付
 * @param endDate 取得終了日付
 * @param db Drizzle ORMのDBインスタンス
 * @return 全履歴の配列
 */
export const getRecipeHistories = async (
	startDate: Date,
	endDate: Date,
	db: typeof import("../../db").db,
): Promise<Histories[]> => {
	// startDate, endDate を日付だけの文字列（"YYYY-MM-DD"）に正規化
	const start = startDate.toISOString().slice(0, 10);
	const end = endDate.toISOString().slice(0, 10);
	return await db
		.select()
		.from(histories)
		.where(between(histories.ate_date, start, end));
};

/**
 * [個別取得] 指定IDの履歴を取得
 * @param id 履歴ID
 * @param db Drizzle ORMのDBインスタンス
 * @return 指定IDの履歴
 */
export const getRecipeHistoryById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<Histories> => {
	const result = await db
		.select()
		.from(histories)
		.where(eq(histories.id, id))
		.limit(1);
	const history = result[0];
	if (!history) {
		throw new NotFoundError(`Recipe history with ID ${id} not found.`);
	}
	return history;
};

/**
 * [新規作成] レシピ履歴を新規作成
 * @param newHistory 新規作成する履歴データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたレシピ履歴
 */
export const createRecipeHistory = async (
	newHistory: Omit<Histories, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Histories> => {
	const result = await db.insert(histories).values(newHistory).returning();
	return result[0];
};

/**
 * [更新] レシピ履歴を更新
 * @param id 履歴ID
 * @param newHistory 更新する履歴データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたレシピ履歴
 */
export const updateRecipeHistory = async (
	id: number,
	newHistory: Omit<Histories, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Histories> => {
	const result = await db
		.update(histories)
		.set({
			...newHistory,
			updated_at: new Date(),
		})
		.where(eq(histories.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Recipe history with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] レシピ履歴を削除
 * @param id 履歴ID
 * @param db Drizzle ORMのDBインスタンス
 */
export const deleteRecipeHistory = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db
		.delete(histories)
		.where(eq(histories.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Recipe history with ID ${id} not found.`);
	}
};
