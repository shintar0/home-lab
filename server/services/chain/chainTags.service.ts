import { eq } from "drizzle-orm";
import { chainTags } from "../../../db/schema/chain.js";
import type { ChainTag } from "../../../types/chain.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] チェーン店タグを名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getChainTags = async (
	db: typeof import("../../db.js").db,
): Promise<ChainTag[]> => {
	return await db.select().from(chainTags).orderBy(chainTags.name);
};

/**
 * [新規作成] チェーン店タグを新規作成
 * @param name タグ名
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたタグ
 */
export const createChainTag = async (
	name: string,
	db: typeof import("../../db.js").db,
): Promise<ChainTag> => {
	const result = await db.insert(chainTags).values({ name }).returning();
	return result[0];
};

/**
 * [削除] チェーン店タグを削除（関連する chain_chain_tags も cascade で削除される）
 * @param id タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteChainTag = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(chainTags)
		.where(eq(chainTags.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Chain tag with ID ${id} not found.`);
	}
};
