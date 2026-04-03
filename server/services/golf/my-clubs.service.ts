import { eq, sql } from "drizzle-orm";
import { myClubs } from "../../../db/schema/golf.js";
import type { MyClubs } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全マイクラブを取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全マイクラブの配列
 */
export const getMyClubs = async (
	db: typeof import("../../db.js").db,
): Promise<MyClubs[]> => {
	// ロフト角の昇順で並べ、未設定（null）のものは末尾に表示する
	return await db
		.select()
		.from(myClubs)
		.orderBy(sql`${myClubs.loft_angle} ASC NULLS LAST`);
};

/**
 * [個別取得] IDでマイクラブを取得
 * @param id マイクラブID
 * @param db Drizzle ORMのDBインスタンス
 * @return マイクラブ
 * @throws {NotFoundError} 見つからない場合
 */
export const getMyClubById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<MyClubs> => {
	const result = await db
		.select()
		.from(myClubs)
		.where(eq(myClubs.id, id))
		.limit(1);
	const club = result[0];
	if (!club) {
		throw new NotFoundError(`MyClub with ID ${id} not found.`);
	}
	return club;
};

/**
 * [新規作成] マイクラブを新規作成
 * @param data 新規作成するマイクラブデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたマイクラブ
 */
export const createMyClub = async (
	data: Omit<MyClubs, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<MyClubs> => {
	const result = await db.insert(myClubs).values(data).returning();
	return result[0];
};

/**
 * [更新] マイクラブを更新
 * @param id マイクラブID
 * @param data 更新するマイクラブデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたマイクラブ
 * @throws {NotFoundError} 見つからない場合
 */
export const updateMyClub = async (
	id: number,
	data: Omit<MyClubs, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<MyClubs> => {
	const result = await db
		.update(myClubs)
		.set({ ...data, updated_at: new Date() })
		.where(eq(myClubs.id, id))
		.returning();
	const updated = result[0];
	if (!updated) {
		throw new NotFoundError(`MyClub with ID ${id} not found.`);
	}
	return updated;
};

/**
 * [削除] マイクラブを削除
 * @param id マイクラブID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 見つからない場合
 */
export const deleteMyClub = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(myClubs).where(eq(myClubs.id, id)).returning();
	if (result.length === 0) {
		throw new NotFoundError(`MyClub with ID ${id} not found.`);
	}
};
