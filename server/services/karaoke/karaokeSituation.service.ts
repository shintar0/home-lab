import { and, eq } from "drizzle-orm";
import {
	karaokeSituations,
	karaokeSongSituations,
} from "../../../db/schema/karaoke.js";
import type {
	KaraokeSituation,
	KaraokeSongSituation,
} from "../../../types/karaoke.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全シチュエーションを名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns シチュエーションの配列
 */
export const getKaraokeSituations = async (
	db: typeof import("../../db.js").db,
): Promise<KaraokeSituation[]> => {
	return db.select().from(karaokeSituations).orderBy(karaokeSituations.name);
};

/**
 * [新規作成] シチュエーションを新規作成
 * @param name シチュエーション名
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたシチュエーション
 */
export const createKaraokeSituation = async (
	name: string,
	db: typeof import("../../db.js").db,
): Promise<KaraokeSituation> => {
	const result = await db
		.insert(karaokeSituations)
		.values({ name })
		.returning();
	return result[0];
};

/**
 * [削除] シチュエーションを削除（関連する song_situations も cascade で削除される）
 * @param id シチュエーションID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} シチュエーションが見つからない場合
 */
export const deleteKaraokeSituation = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(karaokeSituations)
		.where(eq(karaokeSituations.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Karaoke situation with ID ${id} not found.`);
	}
};

/**
 * [曲別取得] 指定曲IDのシチュエーション一覧を取得
 * @param songId 曲ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns シチュエーションの配列
 */
export const getSituationsBySongId = async (
	songId: number,
	db: typeof import("../../db.js").db,
): Promise<KaraokeSituation[]> => {
	const rows = await db
		.select({ situation: karaokeSituations })
		.from(karaokeSongSituations)
		.innerJoin(
			karaokeSituations,
			eq(karaokeSongSituations.situation_id, karaokeSituations.id),
		)
		.where(eq(karaokeSongSituations.song_id, songId))
		.orderBy(karaokeSituations.name);
	return rows.map((r) => r.situation);
};

/**
 * [シチュエーション付け] 曲にシチュエーションを付ける（既に付いている場合はそのまま返す）
 * @param songId 曲ID
 * @param situationId シチュエーションID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成またはすでに存在する紐付けレコード
 */
export const attachSituationToSong = async (
	songId: number,
	situationId: number,
	db: typeof import("../../db.js").db,
): Promise<KaraokeSongSituation> => {
	// 既存の紐付けを確認してから挿入する
	const existing = await db
		.select()
		.from(karaokeSongSituations)
		.where(
			and(
				eq(karaokeSongSituations.song_id, songId),
				eq(karaokeSongSituations.situation_id, situationId),
			),
		)
		.limit(1);
	if (existing.length > 0) {
		return existing[0];
	}
	const result = await db
		.insert(karaokeSongSituations)
		.values({ song_id: songId, situation_id: situationId })
		.returning();
	return result[0];
};

/**
 * [シチュエーション外し] 曲からシチュエーションを外す
 * @param songId 曲ID
 * @param situationId シチュエーションID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachSituationFromSong = async (
	songId: number,
	situationId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(karaokeSongSituations)
		.where(
			and(
				eq(karaokeSongSituations.song_id, songId),
				eq(karaokeSongSituations.situation_id, situationId),
			),
		)
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(
			`Karaoke song_situation song_id=${songId} situation_id=${situationId} not found.`,
		);
	}
};
