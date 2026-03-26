import { eq } from "drizzle-orm";
import { mangaAuthors } from "../../../db/schema/manga.js";
import type { MangaAuthor } from "../../../types/manga.js";
import type { MangaAuthorCreateInput } from "../../../validations/manga/author.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 作者一覧を名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作者の配列
 */
export const getMangaAuthors = async (
	db: typeof import("../../db.js").db,
): Promise<MangaAuthor[]> => {
	return db.select().from(mangaAuthors).orderBy(mangaAuthors.name);
};

/**
 * [新規作成] 作者を新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された作者
 */
export const createMangaAuthor = async (
	body: MangaAuthorCreateInput,
	db: typeof import("../../db.js").db,
): Promise<MangaAuthor> => {
	const result = await db
		.insert(mangaAuthors)
		.values({ name: body.name })
		.returning();
	return result[0];
};

/**
 * [削除] 作者を削除
 * @param id 作者ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 作者が見つからない場合
 */
export const deleteMangaAuthor = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(mangaAuthors)
		.where(eq(mangaAuthors.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Author with ID ${id} not found.`);
	}
};
