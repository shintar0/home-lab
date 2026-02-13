import { eq } from "drizzle-orm";
import type { Records } from "../../../db/schema/growth.js";
import { records } from "../../../db/schema/growth.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全記録を取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全記録の配列
 */
export const getRecords = async (
	db: typeof import("../../db").db,
): Promise<Records[]> => {
	return await db.select().from(records);
};

/**
 * [個別取得] IDで記録を取得
 * @param id 記録ID
 * @param db Drizzle ORMのDBインスタンス
 * @return 記録
 * @throws {NotFoundError} 記録が見つからない場合
 */
export const getRecordById = async (
	id: number,
	db: typeof import("../../db").db,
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
 * [新規作成] 記録を新規作成
 * @param newRecord 新規作成する記録データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された記録
 */
export const createRecord = async (
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Records> => {
	const result = await db.insert(records).values(newRecord).returning();
	return result[0];
};

/**
 * [更新] 記録を更新
 * @param id 記録ID
 * @param newRecord 更新する記録データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された記録
 */
export const updateRecord = async (
	id: number,
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Records> => {
	const result = await db
		.update(records)
		.set({
			child_id: newRecord.child_id,
			record_date: newRecord.record_date,
			height: newRecord.height,
			weight: newRecord.weight,
			updated_at: new Date(),
		})
		.where(eq(records.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 記録を削除
 * @param id 記録ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 記録が見つからない場合
 */
export const deleteRecord = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db.delete(records).where(eq(records.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
};
