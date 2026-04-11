import { eq } from "drizzle-orm";
import { karaokeArtists } from "../../../db/schema/karaoke.js";
import type { KaraokeArtist } from "../../../types/karaoke.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全アーティストを名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns アーティストの配列
 */
export const getKaraokeArtists = async (
	db: typeof import("../../db.js").db,
): Promise<KaraokeArtist[]> => {
	return db.select().from(karaokeArtists).orderBy(karaokeArtists.name);
};

/**
 * [新規作成] アーティストを新規作成
 * @param name アーティスト名
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたアーティスト
 */
export const createKaraokeArtist = async (
	name: string,
	db: typeof import("../../db.js").db,
): Promise<KaraokeArtist> => {
	const result = await db.insert(karaokeArtists).values({ name }).returning();
	return result[0];
};

/**
 * [削除] アーティストを削除
 * @param id アーティストID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} アーティストが見つからない場合
 */
export const deleteKaraokeArtist = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(karaokeArtists)
		.where(eq(karaokeArtists.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Karaoke artist with ID ${id} not found.`);
	}
};
