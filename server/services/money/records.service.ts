import { and, eq } from "drizzle-orm";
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
 * [作成・更新] レコードをupsert（year+monthで判定）
 */
export const upsertRecord = async (
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Records> => {
	// 既存レコードをyear+monthで検索
	const existing = await db
		.select()
		.from(records)
		.where(
			and(eq(records.year, newRecord.year), eq(records.month, newRecord.month)),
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
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db.delete(records).where(eq(records.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
};
