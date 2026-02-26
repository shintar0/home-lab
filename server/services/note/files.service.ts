import { eq } from "drizzle-orm";
import { files } from "../../../db/schema/note.js";
import type { NoteFile } from "../../../types/note.js";
import type { NoteFileBodyInput } from "../../../validations/note/files.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/** DBの行をフロントエンドの NoteFile 型に変換する */
export const toNoteFile = (row: typeof files.$inferSelect): NoteFile => ({
	id: row.id,
	name: row.name,
	content: row.content,
	created_at: row.created_at.toISOString(),
	updated_at: row.updated_at.toISOString(),
});

/**
 * [一覧取得] ノートファイルの一覧を取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns ノートファイルの配列
 */
export const getNoteFiles = async (
	db: typeof import("../../db.js").db,
): Promise<NoteFile[]> => {
	const rows = await db.select().from(files).orderBy(files.updated_at);
	return rows.map(toNoteFile);
};

/**
 * [1件取得] ノートファイルを1件取得
 * @param id ファイルID
 * @param db Drizzle ORMのDBインスタンス
 * @returns ノートファイル
 * @throws {NotFoundError} ファイルが見つからない場合
 */
export const getNoteFile = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<NoteFile> => {
	const rows = await db.select().from(files).where(eq(files.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Note file with ID ${id} not found.`);
	}
	return toNoteFile(rows[0]);
};

/**
 * [新規作成] ノートファイルを新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたノートファイル
 */
export const createNoteFile = async (
	body: NoteFileBodyInput,
	db: typeof import("../../db.js").db,
): Promise<NoteFile> => {
	const result = await db
		.insert(files)
		.values({ name: body.name, content: body.content })
		.returning();
	return toNoteFile(result[0]);
};

/**
 * [更新] ノートファイルを更新
 * @param id ファイルID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたノートファイル
 * @throws {NotFoundError} ファイルが見つからない場合
 */
export const updateNoteFile = async (
	id: number,
	body: NoteFileBodyInput,
	db: typeof import("../../db.js").db,
): Promise<NoteFile> => {
	const result = await db
		.update(files)
		.set({ name: body.name, content: body.content, updated_at: new Date() })
		.where(eq(files.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Note file with ID ${id} not found.`);
	}
	return toNoteFile(result[0]);
};

/**
 * [削除] ノートファイルを削除
 * @param id ファイルID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ファイルが見つからない場合
 */
export const deleteNoteFile = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(files)
		.where(eq(files.id, id))
		.returning({ id: files.id });
	if (result.length === 0) {
		throw new NotFoundError(`Note file with ID ${id} not found.`);
	}
};
