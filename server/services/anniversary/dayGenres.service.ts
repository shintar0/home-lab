import { and, eq } from "drizzle-orm";
import { dayGenres } from "../../../db/schema/anniversary.js";
import type { DayGenres } from "../../../types/anniversary.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [記念日別取得] 指定記念日IDのジャンル紐付け一覧を取得
 * @param dayId 記念日ID
 * @param db Drizzle ORMのDBインスタンス
 * @return ジャンル紐付けの配列
 */
export const getAnniversaryDayGenresByDayId = async (
	dayId: number,
	db: typeof import("../../db.js").db,
): Promise<DayGenres[]> => {
	return await db.select().from(dayGenres).where(eq(dayGenres.day_id, dayId));
};

/**
 * [新規作成] 記念日とジャンルを紐付け
 * @param newDayGenre 新規作成する紐付けデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された紐付け
 */
export const createAnniversaryDayGenre = async (
	newDayGenre: Omit<DayGenres, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<DayGenres> => {
	const result = await db.insert(dayGenres).values(newDayGenre).returning();
	return result[0];
};

/**
 * [削除] 指定IDの紐付けを削除
 * @param id 紐付けID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const deleteAnniversaryDayGenre = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(dayGenres)
		.where(eq(dayGenres.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Anniversary day_genre with ID ${id} not found.`);
	}
};

/**
 * [削除] 指定記念日IDとジャンルIDの紐付けを削除
 * @param dayId 記念日ID
 * @param genreId ジャンルID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const deleteAnniversaryDayGenreByIds = async (
	dayId: number,
	genreId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(dayGenres)
		.where(and(eq(dayGenres.day_id, dayId), eq(dayGenres.genre_id, genreId)))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(
			`Anniversary day_genre with day_id=${dayId} and genre_id=${genreId} not found.`,
		);
	}
};
