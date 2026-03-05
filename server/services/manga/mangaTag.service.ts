import { and, eq } from "drizzle-orm";
import { mangaMangaTags, mangaTags } from "../../../db/schema/manga.js";
import type { MangaMangaTag, MangaTag } from "../../../types/manga.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全漫画タグを名前順で取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getMangaTags = async (
	db: typeof import("../../db.js").db,
): Promise<MangaTag[]> => {
	return await db.select().from(mangaTags).orderBy(mangaTags.name);
};

/**
 * [新規作成] 漫画タグを新規作成
 * @param name タグ名
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたタグ
 */
export const createMangaTag = async (
	name: string,
	db: typeof import("../../db.js").db,
): Promise<MangaTag> => {
	const result = await db.insert(mangaTags).values({ name }).returning();
	return result[0];
};

/**
 * [削除] 漫画タグを削除（関連する manga_tags も cascade で削除される）
 * @param id タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteMangaTag = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(mangaTags)
		.where(eq(mangaTags.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Manga tag with ID ${id} not found.`);
	}
};

/**
 * [漫画別取得] 指定漫画IDのタグ一覧を取得
 * @param mangaId 漫画ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getTagsByMangaId = async (
	mangaId: number,
	db: typeof import("../../db.js").db,
): Promise<MangaTag[]> => {
	const rows = await db
		.select({ tag: mangaTags })
		.from(mangaMangaTags)
		.innerJoin(mangaTags, eq(mangaMangaTags.tag_id, mangaTags.id))
		.where(eq(mangaMangaTags.manga_id, mangaId))
		.orderBy(mangaTags.name);
	return rows.map((r) => r.tag);
};

/**
 * [タグ付け] 漫画にタグを付ける（既に付いている場合はそのまま返す）
 * @param mangaId 漫画ID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成またはすでに存在する紐付けレコード
 */
export const attachTagToManga = async (
	mangaId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<MangaMangaTag> => {
	// 重複時は既存レコードをそのまま返す
	const existing = await db
		.select()
		.from(mangaMangaTags)
		.where(
			and(
				eq(mangaMangaTags.manga_id, mangaId),
				eq(mangaMangaTags.tag_id, tagId),
			),
		)
		.limit(1);
	if (existing.length > 0) {
		return existing[0];
	}
	const result = await db
		.insert(mangaMangaTags)
		.values({ manga_id: mangaId, tag_id: tagId })
		.returning();
	return result[0];
};

/**
 * [タグ外し] 漫画からタグを外す
 * @param mangaId 漫画ID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromManga = async (
	mangaId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(mangaMangaTags)
		.where(
			and(
				eq(mangaMangaTags.manga_id, mangaId),
				eq(mangaMangaTags.tag_id, tagId),
			),
		)
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(
			`Manga tag relation manga_id=${mangaId} tag_id=${tagId} not found.`,
		);
	}
};
