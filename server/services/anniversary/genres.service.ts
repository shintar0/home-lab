import { eq } from "drizzle-orm";
import { genres } from "../../../db/schema/anniversary.js";
import type { Genres } from "../../../types/anniversary.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全ジャンルを取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全ジャンルの配列
 */
export const getAnniversaryGenres = async (
	db: typeof import("../../db.js").db,
): Promise<Genres[]> => {
	return await db.select().from(genres).orderBy(genres.name);
};

/**
 * [個別取得] IDでジャンルを取得
 * @param id ジャンルID
 * @param db Drizzle ORMのDBインスタンス
 * @return ジャンル
 * @throws {NotFoundError} ジャンルが見つからない場合
 */
export const getAnniversaryGenreById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Genres> => {
	const result = await db
		.select()
		.from(genres)
		.where(eq(genres.id, id))
		.limit(1);
	const genre = result[0];
	if (!genre) {
		throw new NotFoundError(`Anniversary genre with ID ${id} not found.`);
	}
	return genre;
};

/**
 * [新規作成] ジャンルを新規作成
 * @param newGenre 新規作成するジャンルデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたジャンル
 */
export const createAnniversaryGenre = async (
	newGenre: Omit<Genres, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Genres> => {
	const result = await db.insert(genres).values(newGenre).returning();
	return result[0];
};

/**
 * [更新] ジャンルを更新
 * @param id ジャンルID
 * @param newGenre 更新するジャンルデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたジャンル
 * @throws {NotFoundError} ジャンルが見つからない場合
 */
export const updateAnniversaryGenre = async (
	id: number,
	newGenre: Omit<Genres, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Genres> => {
	const result = await db
		.update(genres)
		.set({
			name: newGenre.name,
			updated_at: new Date(),
		})
		.where(eq(genres.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Anniversary genre with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] ジャンルを削除
 * @param id ジャンルID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ジャンルが見つからない場合
 */
export const deleteAnniversaryGenre = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(genres).where(eq(genres.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Anniversary genre with ID ${id} not found.`);
	}
};
