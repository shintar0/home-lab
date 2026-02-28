import { desc, eq } from "drizzle-orm";
import { practiceNotes } from "../../../db/schema/golf.js";
import type { PracticeNote } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全練習日記を練習日の降順で取得
 * @param db Drizzle ORMのDBインスタンス
 */
export const getPracticeNotes = async (
	db: typeof import("../../db").db,
): Promise<PracticeNote[]> => {
	return await db
		.select()
		.from(practiceNotes)
		.orderBy(desc(practiceNotes.practiced_at), desc(practiceNotes.created_at));
};

/**
 * [個別取得] IDで練習日記を取得
 * @param id 練習日記ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 見つからない場合
 */
export const getPracticeNoteById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<PracticeNote> => {
	const result = await db
		.select()
		.from(practiceNotes)
		.where(eq(practiceNotes.id, id))
		.limit(1);
	const note = result[0];
	if (!note) {
		throw new NotFoundError(`PracticeNote with ID ${id} not found.`);
	}
	return note;
};

/**
 * [新規作成] 練習日記を新規作成
 * @param data 作成する練習日記データ
 * @param db Drizzle ORMのDBインスタンス
 */
export const createPracticeNote = async (
	data: Omit<PracticeNote, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<PracticeNote> => {
	const result = await db.insert(practiceNotes).values(data).returning();
	return result[0];
};

/**
 * [更新] 練習日記を更新
 * @param id 練習日記ID
 * @param data 更新する練習日記データ
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 見つからない場合
 */
export const updatePracticeNote = async (
	id: number,
	data: Omit<PracticeNote, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<PracticeNote> => {
	const result = await db
		.update(practiceNotes)
		.set({ ...data, updated_at: new Date() })
		.where(eq(practiceNotes.id, id))
		.returning();
	const updated = result[0];
	if (!updated) {
		throw new NotFoundError(`PracticeNote with ID ${id} not found.`);
	}
	return updated;
};

/**
 * [削除] 練習日記を削除
 * @param id 練習日記ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 見つからない場合
 */
export const deletePracticeNote = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db
		.delete(practiceNotes)
		.where(eq(practiceNotes.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`PracticeNote with ID ${id} not found.`);
	}
};
