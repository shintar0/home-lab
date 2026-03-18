import { and, eq, inArray } from "drizzle-orm";
import {
	bookmarkBookmarkTags,
	bookmarks,
	bookmarkTags,
} from "../../../db/schema/bookmark.js";
import type {
	BookmarkBookmarkTag,
	BookmarkTag,
} from "../../../types/bookmark.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] ブックマークタグを表示モードで絞り込んで名前順で取得
 * 通常/SECRETモードを混在させないため、モードに対応したブックマークに付いたタグのみ返す
 * @param hidden true のとき隠しブックマークに付いたタグのみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 */
export const getBookmarkTags = async (
	hidden: boolean,
	db: typeof import("../../db.js").db,
): Promise<BookmarkTag[]> => {
	const rows = await db
		.selectDistinct({ tag: bookmarkTags })
		.from(bookmarkTags)
		.innerJoin(
			bookmarkBookmarkTags,
			eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id),
		)
		.innerJoin(bookmarks, eq(bookmarkBookmarkTags.bookmark_id, bookmarks.id))
		.where(eq(bookmarks.hidden, hidden))
		.orderBy(bookmarkTags.name);
	return rows.map((r) => r.tag);
};

/**
 * [新規作成] ブックマークタグを新規作成
 * @param name タグ名
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたタグ
 */
export const createBookmarkTag = async (
	name: string,
	db: typeof import("../../db.js").db,
): Promise<BookmarkTag> => {
	const result = await db.insert(bookmarkTags).values({ name }).returning();
	return result[0];
};

/**
 * [削除] ブックマークタグを削除（関連する bookmark_bookmark_tags も cascade で削除される）
 * @param id タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteBookmarkTag = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(bookmarkTags)
		.where(eq(bookmarkTags.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Bookmark tag with ID ${id} not found.`);
	}
};

/**
 * [ブックマーク別取得] 指定ブックマークIDのタグ一覧を取得
 * @param bookmarkId ブックマークID
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグの配列
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const getTagsByBookmarkId = async (
	bookmarkId: number,
	db: typeof import("../../db.js").db,
): Promise<BookmarkTag[]> => {
	// ブックマークの存在を確認
	const bookmark = await db
		.select({ id: bookmarks.id })
		.from(bookmarks)
		.where(eq(bookmarks.id, bookmarkId))
		.limit(1);
	if (bookmark.length === 0) {
		throw new NotFoundError(`Bookmark with ID ${bookmarkId} not found.`);
	}
	const rows = await db
		.select({ tag: bookmarkTags })
		.from(bookmarkBookmarkTags)
		.innerJoin(bookmarkTags, eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id))
		.where(eq(bookmarkBookmarkTags.bookmark_id, bookmarkId))
		.orderBy(bookmarkTags.name);
	return rows.map((r) => r.tag);
};

/**
 * [タグ付け] ブックマークにタグを付ける（既に付いている場合はそのまま返す）
 * @param bookmarkId ブックマークID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成またはすでに存在する紐付けレコード
 */
export const attachTagToBookmark = async (
	bookmarkId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<BookmarkBookmarkTag> => {
	// ブックマークの存在を確認
	const bookmark = await db
		.select({ id: bookmarks.id })
		.from(bookmarks)
		.where(eq(bookmarks.id, bookmarkId))
		.limit(1);
	if (bookmark.length === 0) {
		throw new NotFoundError(`Bookmark with ID ${bookmarkId} not found.`);
	}
	// 重複時は既存レコードをそのまま返す
	const existing = await db
		.select()
		.from(bookmarkBookmarkTags)
		.where(
			and(
				eq(bookmarkBookmarkTags.bookmark_id, bookmarkId),
				eq(bookmarkBookmarkTags.tag_id, tagId),
			),
		)
		.limit(1);
	if (existing.length > 0) {
		return existing[0];
	}
	const result = await db
		.insert(bookmarkBookmarkTags)
		.values({ bookmark_id: bookmarkId, tag_id: tagId })
		.returning();
	return result[0];
};

/**
 * [タグ外し] ブックマークからタグを外す
 * @param bookmarkId ブックマークID
 * @param tagId タグID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromBookmark = async (
	bookmarkId: number,
	tagId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(bookmarkBookmarkTags)
		.where(
			and(
				eq(bookmarkBookmarkTags.bookmark_id, bookmarkId),
				eq(bookmarkBookmarkTags.tag_id, tagId),
			),
		)
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(
			`Tag attachment (bookmark: ${bookmarkId}, tag: ${tagId}) not found.`,
		);
	}
};

/**
 * [タグ全置換] ブックマークのタグを新しいリストで全置換する
 * @param bookmarkId ブックマークID
 * @param tagIds 新しいタグIDのリスト
 * @param db Drizzle ORMのDBインスタンス
 */
export const replaceTagsOnBookmark = async (
	bookmarkId: number,
	tagIds: number[],
	db: typeof import("../../db.js").db,
): Promise<void> => {
	// 既存の全タグ付けを削除
	await db
		.delete(bookmarkBookmarkTags)
		.where(eq(bookmarkBookmarkTags.bookmark_id, bookmarkId));
	// 新しいタグを追加
	if (tagIds.length > 0) {
		await db
			.insert(bookmarkBookmarkTags)
			.values(
				tagIds.map((tagId) => ({ bookmark_id: bookmarkId, tag_id: tagId })),
			);
	}
};

/**
 * [タグ一括取得] 複数ブックマークIDに紐づくタグを一括取得してマップで返す
 * @param bookmarkIds ブックマークIDの配列
 * @param db Drizzle ORMのDBインスタンス
 * @returns bookmark_idをキーとするタグ配列マップ
 */
export const getTagsByBookmarkIds = async (
	bookmarkIds: number[],
	db: typeof import("../../db.js").db,
): Promise<Map<number, BookmarkTag[]>> => {
	if (bookmarkIds.length === 0) return new Map();
	const tagRows = await db
		.select({
			bookmark_id: bookmarkBookmarkTags.bookmark_id,
			tag: bookmarkTags,
		})
		.from(bookmarkBookmarkTags)
		.innerJoin(bookmarkTags, eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id))
		.where(inArray(bookmarkBookmarkTags.bookmark_id, bookmarkIds))
		.orderBy(bookmarkTags.name);

	const map = new Map<number, BookmarkTag[]>();
	for (const row of tagRows) {
		const list = map.get(row.bookmark_id) ?? [];
		list.push(row.tag);
		map.set(row.bookmark_id, list);
	}
	return map;
};
