import { eq } from "drizzle-orm";
import { mangaBooks } from "../../../db/schema/manga.js";
import type { MangaBook } from "../../../types/manga.js";
import type {
	MangaBookCreateInput,
	MangaBookUpdateInput,
} from "../../../validations/manga/book.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 単行本一覧を名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns 単行本の配列
 */
export const getMangaBooks = async (
	db: typeof import("../../db.js").db,
): Promise<MangaBook[]> => {
	return db.select().from(mangaBooks).orderBy(mangaBooks.name);
};

/**
 * [新規作成] 単行本を新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された単行本
 */
export const createMangaBook = async (
	body: MangaBookCreateInput,
	db: typeof import("../../db.js").db,
): Promise<MangaBook> => {
	const result = await db
		.insert(mangaBooks)
		.values({
			name: body.name,
			author_id: body.author_id ?? null,
			circle_id: body.circle_id ?? null,
		})
		.returning();
	return result[0];
};

/**
 * [削除] 単行本を削除
 * @param id 単行本ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 単行本が見つからない場合
 */
export const deleteMangaBook = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(mangaBooks)
		.where(eq(mangaBooks.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Book with ID ${id} not found.`);
	}
};

/**
 * [更新] 単行本を更新（作者・サークル紐づけ変更含む）
 * @param id 単行本ID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された単行本
 * @throws {NotFoundError} 単行本が見つからない場合
 */
export const updateMangaBook = async (
	id: number,
	body: MangaBookUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<MangaBook> => {
	const result = await db
		.update(mangaBooks)
		.set({ ...body, updated_at: new Date() })
		.where(eq(mangaBooks.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Book with ID ${id} not found.`);
	}
	return result[0];
};
