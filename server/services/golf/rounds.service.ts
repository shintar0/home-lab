import { eq } from "drizzle-orm";
import type { Rounds } from "../../../db/schema/golf.js";
import { rounds } from "../../../db/schema/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全ラウンドを取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全ラウンドの配列
 */
export const getRounds = async (
	db: typeof import("../../db").db,
): Promise<Rounds[]> => {
	return await db.select().from(rounds);
};

/**
 * [個別取得] IDでラウンドを取得
 * @param id ラウンドID
 * @param db Drizzle ORMのDBインスタンス
 * @return ラウンド
 * @throws {NotFoundError} ラウンドが見つからない場合
 */
export const getRoundById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<Rounds> => {
	const result = await db
		.select()
		.from(rounds)
		.where(eq(rounds.id, id))
		.limit(1);
	const round = result[0];
	if (!round) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}
	return round;
};

/**
 * [新規作成] ラウンドを新規作成
 * @param newRound 新規作成するラウンドデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたラウンド
 */
export const createRound = async (
	newRound: Omit<Rounds, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Rounds> => {
	const result = await db.insert(rounds).values(newRound).returning();
	return result[0];
};

/**
 * [更新] ラウンドを更新
 * @param id ラウンドID
 * @param newRound 更新するラウンドデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたラウンド
 */
export const updateRound = async (
	id: number,
	newRound: Omit<Rounds, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Rounds> => {
	const result = await db
		.update(rounds)
		.set({
			course_id: newRound.course_id,
			played_at: newRound.played_at,
			updated_at: new Date(),
		})
		.where(eq(rounds.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] ラウンドを削除
 * @param id ラウンドID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ラウンドが見つからない場合
 */
export const deleteRound = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db.delete(rounds).where(eq(rounds.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}
};
