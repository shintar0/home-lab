import type { MangaBook } from "../../../types/manga.js";
import type {
	MangaBookCreateInput,
	MangaBookUpdateInput,
} from "../../../validations/manga/book.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaBookRepository } from "../../repositories/manga/mangaBook.repository.js";

/**
 * [一覧取得] 単行本一覧を名前順で取得
 * @param repo MangaBookRepository
 * @returns 単行本の配列
 */
export const getMangaBooks = async (
	repo: MangaBookRepository,
): Promise<MangaBook[]> => {
	return repo.findAll();
};

/**
 * [新規作成] 単行本を新規作成
 * @param body リクエストボディ
 * @param repo MangaBookRepository
 * @returns 作成された単行本
 */
export const createMangaBook = async (
	body: MangaBookCreateInput,
	repo: MangaBookRepository,
): Promise<MangaBook> => {
	return repo.create(body);
};

/**
 * [削除] 単行本を削除
 * @param id 単行本ID
 * @param repo MangaBookRepository
 * @throws {NotFoundError} 単行本が見つからない場合
 */
export const deleteMangaBook = async (
	id: number,
	repo: MangaBookRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Book with ID ${id} not found.`);
	}
};

/**
 * [更新] 単行本を更新（作者・サークル紐づけ変更含む）
 * @param id 単行本ID
 * @param body リクエストボディ
 * @param repo MangaBookRepository
 * @returns 更新された単行本
 * @throws {NotFoundError} 単行本が見つからない場合
 */
export const updateMangaBook = async (
	id: number,
	body: MangaBookUpdateInput,
	repo: MangaBookRepository,
): Promise<MangaBook> => {
	const updated = await repo.update(id, body);
	if (!updated) {
		throw new NotFoundError(`Book with ID ${id} not found.`);
	}
	return updated;
};
