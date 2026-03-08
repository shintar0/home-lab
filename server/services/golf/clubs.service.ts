import { eq } from "drizzle-orm";
import { clubs } from "../../../db/schema/golf.js";
import type { Clubs } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全ゴルフ場を取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全ゴルフ場の配列
 */
export const getClubs = async (
	db: typeof import("../../db").db,
): Promise<Clubs[]> => {
	return await db.select().from(clubs);
};

/**
 * [個別取得] IDでゴルフ場を取得
 * @param id ゴルフ場ID
 * @param db Drizzle ORMのDBインスタンス
 * @return ゴルフ場
 * @throws {NotFoundError} ゴルフ場が見つからない場合
 */
export const getClubById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<Clubs> => {
	const result = await db.select().from(clubs).where(eq(clubs.id, id)).limit(1);
	const club = result[0];
	if (!club) {
		throw new NotFoundError(`Club with ID ${id} not found.`);
	}
	return club;
};

/**
 * [新規作成] ゴルフ場を新規作成
 * @param newClub 新規作成するゴルフ場データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたゴルフ場
 */
export const createClub = async (
	newClub: Omit<Clubs, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Clubs> => {
	const result = await db.insert(clubs).values(newClub).returning();
	return result[0];
};

/**
 * [更新] ゴルフ場を更新
 * @param id ゴルフ場ID
 * @param newClub 更新するゴルフ場データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたゴルフ場
 */
export const updateClub = async (
	id: number,
	newClub: Omit<Clubs, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Clubs> => {
	const result = await db
		.update(clubs)
		.set({
			name: newClub.name,
			address: newClub.address,
			latitude: newClub.latitude,
			longitude: newClub.longitude,
			visited: newClub.visited,
			updated_at: new Date(),
		})
		.where(eq(clubs.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Club with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] ゴルフ場を削除
 * @param id ゴルフ場ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ゴルフ場が見つからない場合
 */
export const deleteClub = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db.delete(clubs).where(eq(clubs.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Club with ID ${id} not found.`);
	}
};
