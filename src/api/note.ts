import type { NoteFile, NoteFileBody } from "../../types/note";
import { request } from "./client";

/**
 * ノートファイルの一覧を取得
 *
 * @returns ノートファイルの配列（本文なし・一覧用）
 */
export const getNoteFiles = async (): Promise<NoteFile[]> => {
	return request<NoteFile[]>("/notes");
};

/**
 * ノートファイルを1件取得
 *
 * @param id ファイルID
 * @returns ノートファイル（本文含む）
 */
export const getNoteFile = async (id: number): Promise<NoteFile> => {
	return request<NoteFile>(`/notes/${id}`);
};

/**
 * ノートファイルを新規作成
 *
 * @param data ファイル名と本文
 * @returns 作成されたノートファイル
 */
export const createNoteFile = async (data: NoteFileBody): Promise<NoteFile> => {
	return request<NoteFile>("/notes", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * ノートファイルを更新
 *
 * @param id ファイルID
 * @param data 更新するファイル名と本文
 * @returns 更新されたノートファイル
 */
export const updateNoteFile = async (
	id: number,
	data: NoteFileBody,
): Promise<NoteFile> => {
	return request<NoteFile>(`/notes/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * ノートファイルを削除
 *
 * @param id ファイルID
 */
export const deleteNoteFile = async (id: number): Promise<void> => {
	await request<void>(`/notes/${id}`, { method: "DELETE" });
};
