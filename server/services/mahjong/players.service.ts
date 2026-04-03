import { eq } from "drizzle-orm";
import { players } from "../../../db/schema/mahjong.js";
import type { Players } from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全プレーヤーを名前順で取得
 */
export const getPlayers = async (
	db: typeof import("../../db.js").db,
): Promise<Players[]> => {
	return await db.select().from(players).orderBy(players.name);
};

/**
 * [個別取得] IDでプレーヤーを取得
 * @throws {NotFoundError} プレーヤーが見つからない場合
 */
export const getPlayerById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Players> => {
	const result = await db
		.select()
		.from(players)
		.where(eq(players.id, id))
		.limit(1);
	const player = result[0];
	if (!player) {
		throw new NotFoundError(`Player with ID ${id} not found.`);
	}
	return player;
};

/**
 * [新規作成] プレーヤーを新規作成
 */
export const createPlayer = async (
	newPlayer: Omit<Players, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Players> => {
	const result = await db.insert(players).values(newPlayer).returning();
	return result[0];
};

/**
 * [更新] プレーヤーを更新
 * @throws {NotFoundError} プレーヤーが見つからない場合
 */
export const updatePlayer = async (
	id: number,
	newPlayer: Omit<Players, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Players> => {
	const result = await db
		.update(players)
		.set({ ...newPlayer, updated_at: new Date() })
		.where(eq(players.id, id))
		.returning();
	if (!result[0]) {
		throw new NotFoundError(`Player with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] プレーヤーを削除
 * @throws {NotFoundError} プレーヤーが見つからない場合
 */
export const deletePlayer = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(players).where(eq(players.id, id)).returning();
	if (!result[0]) {
		throw new NotFoundError(`Player with ID ${id} not found.`);
	}
};
