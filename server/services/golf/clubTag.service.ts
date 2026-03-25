import { and, eq } from "drizzle-orm";
import { clubClubTags, clubTags } from "../../../db/schema/golf.js";
import type { ClubClubTag, ClubTag } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全ゴルフ場タグを名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getClubTags = async (
	db: typeof import("../../db.js").db,
): Promise<ClubTag[]> => {
	return await db.select().from(clubTags).orderBy(clubTags.name);
};

/**
 * [新規作成] ゴルフ場タグを新規作成
 * @param name タグ名
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたタグ
 */
export const createClubTag = async (
	name: string,
	db: typeof import("../../db.js").db,
): Promise<ClubTag> => {
	const result = await db.insert(clubTags).values({ name }).returning();
	return result[0];
};

/**
 * [削除] ゴルフ場タグを削除（関連する club_club_tags も cascade で削除される）
 * @param id タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteClubTag = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(clubTags)
		.where(eq(clubTags.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Club tag with ID ${id} not found.`);
	}
};

/**
 * [ゴルフ場別取得] 指定ゴルフ場IDのタグ一覧を取得
 * @param clubId ゴルフ場ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getTagsByClubId = async (
	clubId: number,
	db: typeof import("../../db.js").db,
): Promise<ClubTag[]> => {
	const rows = await db
		.select({ tag: clubTags })
		.from(clubClubTags)
		.innerJoin(clubTags, eq(clubClubTags.tag_id, clubTags.id))
		.where(eq(clubClubTags.club_id, clubId))
		.orderBy(clubTags.name);
	return rows.map((r) => r.tag);
};

/**
 * [タグ付け] ゴルフ場にタグを付ける（既に付いている場合はそのまま返す）
 * @param clubId ゴルフ場ID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成またはすでに存在する紐付けレコード
 */
export const attachTagToClub = async (
	clubId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<ClubClubTag> => {
	// 重複時は既存レコードをそのまま返す
	const existing = await db
		.select()
		.from(clubClubTags)
		.where(
			and(eq(clubClubTags.club_id, clubId), eq(clubClubTags.tag_id, tagId)),
		)
		.limit(1);
	if (existing.length > 0) {
		return existing[0];
	}
	const result = await db
		.insert(clubClubTags)
		.values({ club_id: clubId, tag_id: tagId })
		.returning();
	return result[0];
};

/**
 * [タグ外し] ゴルフ場からタグを外す
 * @param clubId ゴルフ場ID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromClub = async (
	clubId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(clubClubTags)
		.where(
			and(eq(clubClubTags.club_id, clubId), eq(clubClubTags.tag_id, tagId)),
		)
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(
			`Club tag relation (club_id: ${clubId}, tag_id: ${tagId}) not found.`,
		);
	}
};
