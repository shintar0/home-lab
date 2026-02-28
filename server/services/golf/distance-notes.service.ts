import { desc, eq, ilike, or } from "drizzle-orm";
import { distanceNotes } from "../../../db/schema/golf.js";
import type { DistanceNote } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧・検索取得] 距離メモを作成日の降順で取得。キーワード指定時はtitle・contentをあいまい検索
 * @param keyword 検索キーワード（省略時は全件取得）
 * @param db Drizzle ORMのDBインスタンス
 */
export const getDistanceNotes = async (
	keyword: string | undefined,
	db: typeof import("../../db").db,
): Promise<DistanceNote[]> => {
	if (keyword) {
		const pattern = `%${keyword}%`;
		return await db
			.select()
			.from(distanceNotes)
			.where(
				or(
					ilike(distanceNotes.title, pattern),
					ilike(distanceNotes.content, pattern),
				),
			)
			.orderBy(desc(distanceNotes.created_at));
	}
	return await db
		.select()
		.from(distanceNotes)
		.orderBy(desc(distanceNotes.created_at));
};

/**
 * [個別取得] IDで距離メモを取得
 * @param id 距離メモID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 見つからない場合
 */
export const getDistanceNoteById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<DistanceNote> => {
	const result = await db
		.select()
		.from(distanceNotes)
		.where(eq(distanceNotes.id, id))
		.limit(1);
	const note = result[0];
	if (!note) {
		throw new NotFoundError(`DistanceNote with ID ${id} not found.`);
	}
	return note;
};

/**
 * [新規作成] 距離メモを新規作成
 * @param data 作成する距離メモデータ
 * @param db Drizzle ORMのDBインスタンス
 */
export const createDistanceNote = async (
	data: Omit<DistanceNote, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<DistanceNote> => {
	const result = await db.insert(distanceNotes).values(data).returning();
	return result[0];
};

/**
 * [更新] 距離メモを更新
 * @param id 距離メモID
 * @param data 更新する距離メモデータ
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 見つからない場合
 */
export const updateDistanceNote = async (
	id: number,
	data: Omit<DistanceNote, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<DistanceNote> => {
	const result = await db
		.update(distanceNotes)
		.set({ ...data, updated_at: new Date() })
		.where(eq(distanceNotes.id, id))
		.returning();
	const updated = result[0];
	if (!updated) {
		throw new NotFoundError(`DistanceNote with ID ${id} not found.`);
	}
	return updated;
};

/**
 * [削除] 距離メモを削除
 * @param id 距離メモID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 見つからない場合
 */
export const deleteDistanceNote = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db
		.delete(distanceNotes)
		.where(eq(distanceNotes.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`DistanceNote with ID ${id} not found.`);
	}
};
