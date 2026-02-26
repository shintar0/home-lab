import { files } from "../db/schema/note";

/**
 * ノートファイル（schema: note, table: files）
 * @param id - ファイルID（主キー）
 * @param name - ファイル名（拡張子込み、例: "memo.md"）
 * @param content - ファイルの本文テキスト
 * @param created_at - 作成日時
 * @param updated_at - 更新日時
 */
export type Files = typeof files.$inferSelect;

/**
 * フロントエンド向けのノートファイル型
 * DBの Date を string に変換したもの
 */
export type NoteFile = {
	id: number;
	name: string;
	content: string;
	created_at: string;
	updated_at: string;
};

/** ノートファイル作成・更新のリクエストボディ */
export type NoteFileBody = {
	name: string;
	content: string;
};
