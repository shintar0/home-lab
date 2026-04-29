import type { MangaBookThumbnail } from "../../../types/manga.js";
import type { MangaBookThumbnailCreateInput } from "../../../validations/manga/bookThumbnail.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaBookThumbnailRepository } from "../../repositories/manga/mangaBookThumbnail.repository.js";

/**
 * [取得] 単行本サムネイルを取得（未登録の場合は null を返す）
 * @param bookId 単行本ID
 * @param repo MangaBookThumbnailRepository
 * @returns サムネイルレコード、または null（未登録の場合）
 */
export const getMangaBookThumbnail = async (
	bookId: number,
	repo: MangaBookThumbnailRepository,
): Promise<MangaBookThumbnail | null> => {
	return repo.findByBookId(bookId);
};

/**
 * [登録・更新] 単行本サムネイルをupsert
 * @param bookId 単行本ID
 * @param body リクエストボディ（base64画像）
 * @param repo MangaBookThumbnailRepository
 * @returns 保存されたサムネイルレコード
 * @throws {NotFoundError} 単行本が見つからない場合
 */
export const upsertMangaBookThumbnail = async (
	bookId: number,
	body: MangaBookThumbnailCreateInput,
	repo: MangaBookThumbnailRepository,
): Promise<MangaBookThumbnail> => {
	const exists = await repo.bookExists(bookId);
	if (!exists) {
		throw new NotFoundError(`Book with ID ${bookId} not found.`);
	}
	return repo.upsert(bookId, body.thumbnail);
};

/**
 * [削除] 単行本サムネイルを削除
 * @param bookId 単行本ID
 * @param repo MangaBookThumbnailRepository
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMangaBookThumbnail = async (
	bookId: number,
	repo: MangaBookThumbnailRepository,
): Promise<void> => {
	const deleted = await repo.delete(bookId);
	if (!deleted) {
		throw new NotFoundError(`Book thumbnail for book ID ${bookId} not found.`);
	}
};
