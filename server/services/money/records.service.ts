import { eq } from "drizzle-orm";
import { records } from "../../../db/schema/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

type Records = typeof records.$inferSelect;

/**
 * [一覧取得] 全レコードを取得
 */
export const getRecords = async (
	db: typeof import("../../db").db,
): Promise<Records[]> => {
	return await db.select().from(records);
};

/**
 * [個別取得] IDでレコードを取得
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
 * [新規作成] レコードを新規作成
 */
export const createRecord = async (
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Records> => {
	const result = await db.insert(records).values(newRecord).returning();
	return result[0];
};

/**
 * [更新] レコードを更新
 */
export const updateRecord = async (
	id: number,
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Records> => {
	const result = await db
		.update(records)
		.set({
			...newRecord,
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
 * [削除] レコードを削除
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
