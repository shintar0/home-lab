import { eq } from "drizzle-orm";
import { mangaCircles } from "../../../db/schema/manga.js";
import type { MangaCircle } from "../../../types/manga.js";
import type { MangaCircleCreateInput } from "../../../validations/manga/circle.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] サークル一覧を名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns サークルの配列
 */
export const getMangaCircles = async (
	db: typeof import("../../db.js").db,
): Promise<MangaCircle[]> => {
	return db.select().from(mangaCircles).orderBy(mangaCircles.name);
};

/**
 * [新規作成] サークルを新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたサークル
 */
export const createMangaCircle = async (
	body: MangaCircleCreateInput,
	db: typeof import("../../db.js").db,
): Promise<MangaCircle> => {
	const result = await db
		.insert(mangaCircles)
		.values({ name: body.name })
		.returning();
	return result[0];
};

/**
 * [削除] サークルを削除
 * @param id サークルID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} サークルが見つからない場合
 */
export const deleteMangaCircle = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(mangaCircles)
		.where(eq(mangaCircles.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Circle with ID ${id} not found.`);
	}
};
