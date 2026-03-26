import { eq } from "drizzle-orm";
import { mangaBooks, mangaBookThumbnails } from "../../../db/schema/manga.js";
import type { MangaBookThumbnail } from "../../../types/manga.js";
import type { MangaBookThumbnailCreateInput } from "../../../validations/manga/bookThumbnail.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [取得] 単行本サムネイルを取得（未登録の場合は null を返す）
 * @param bookId 単行本ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns サムネイルレコード、または null（未登録の場合）
 */
export const getMangaBookThumbnail = async (
	bookId: number,
	db: typeof import("../../db.js").db,
): Promise<MangaBookThumbnail | null> => {
	const rows = await db
		.select()
		.from(mangaBookThumbnails)
		.where(eq(mangaBookThumbnails.book_id, bookId));
	return rows[0] ?? null;
};

/**
 * [登録・更新] 単行本サムネイルをupsert
 * @param bookId 単行本ID
 * @param body リクエストボディ（base64画像）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 保存されたサムネイルレコード
 * @throws {NotFoundError} 単行本が見つからない場合
 */
export const upsertMangaBookThumbnail = async (
	bookId: number,
	body: MangaBookThumbnailCreateInput,
	db: typeof import("../../db.js").db,
): Promise<MangaBookThumbnail> => {
	// 単行本の存在確認
	const books = await db
		.select()
		.from(mangaBooks)
		.where(eq(mangaBooks.id, bookId));
	if (books.length === 0) {
		throw new NotFoundError(`Book with ID ${bookId} not found.`);
	}

	const result = await db
		.insert(mangaBookThumbnails)
		.values({
			book_id: bookId,
			thumbnail: body.thumbnail,
		})
		.onConflictDoUpdate({
			target: mangaBookThumbnails.book_id,
			set: {
				thumbnail: body.thumbnail,
				updated_at: new Date(),
			},
		})
		.returning();
	return result[0];
};

/**
 * [削除] 単行本サムネイルを削除
 * @param bookId 単行本ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMangaBookThumbnail = async (
	bookId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(mangaBookThumbnails)
		.where(eq(mangaBookThumbnails.book_id, bookId))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Book thumbnail for book ID ${bookId} not found.`);
	}
};
