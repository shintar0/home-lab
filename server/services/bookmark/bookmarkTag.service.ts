import type {
	BookmarkBookmarkTag,
	BookmarkTag,
} from "../../../types/bookmark.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { BookmarkTagRepository } from "../../repositories/bookmark/bookmarkTag.repository.js";

/**
 * [一覧取得] ブックマークタグを表示モードで絞り込んで名前順で取得
 * @param hidden true のとき隠しブックマークに付いたタグのみ返す
 * @param repo BookmarkTagRepository
 * @returns タグの配列
 */
export const getBookmarkTags = async (
	hidden: boolean,
	repo: BookmarkTagRepository,
): Promise<BookmarkTag[]> => {
	return repo.findByHidden(hidden);
};

/**
 * [新規作成] ブックマークタグを新規作成
 * @param name タグ名
 * @param repo BookmarkTagRepository
 * @returns 作成されたタグ
 */
export const createBookmarkTag = async (
	name: string,
	repo: BookmarkTagRepository,
): Promise<BookmarkTag> => {
	return repo.create(name);
};

/**
 * [削除] ブックマークタグを削除（関連する bookmark_bookmark_tags も cascade で削除される）
 * @param id タグID
 * @param repo BookmarkTagRepository
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteBookmarkTag = async (
	id: number,
	repo: BookmarkTagRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Bookmark tag with ID ${id} not found.`);
	}
};

/**
 * [ブックマーク別取得] 指定ブックマークIDのタグ一覧を取得
 * @param bookmarkId ブックマークID
 * @param repo BookmarkTagRepository
 * @returns タグの配列
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const getTagsByBookmarkId = async (
	bookmarkId: number,
	repo: BookmarkTagRepository,
): Promise<BookmarkTag[]> => {
	const exists = await repo.bookmarkExists(bookmarkId);
	if (!exists) {
		throw new NotFoundError(`Bookmark with ID ${bookmarkId} not found.`);
	}
	return repo.findTagsByBookmarkId(bookmarkId);
};

/**
 * [タグ付け] ブックマークにタグを付ける（既に付いている場合はそのまま返す）
 * @param bookmarkId ブックマークID
 * @param tagId タグID
 * @param repo BookmarkTagRepository
 * @returns 作成またはすでに存在する紐付けレコード
 */
export const attachTagToBookmark = async (
	bookmarkId: number,
	tagId: number,
	repo: BookmarkTagRepository,
): Promise<BookmarkBookmarkTag> => {
	const exists = await repo.bookmarkExists(bookmarkId);
	if (!exists) {
		throw new NotFoundError(`Bookmark with ID ${bookmarkId} not found.`);
	}
	const existing = await repo.findAttachment(bookmarkId, tagId);
	if (existing) {
		return existing;
	}
	return repo.attachTag(bookmarkId, tagId);
};

/**
 * [タグ外し] ブックマークからタグを外す
 * @param bookmarkId ブックマークID
 * @param tagId タグID
 * @param repo BookmarkTagRepository
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromBookmark = async (
	bookmarkId: number,
	tagId: number,
	repo: BookmarkTagRepository,
): Promise<void> => {
	const deleted = await repo.detachTag(bookmarkId, tagId);
	if (!deleted) {
		throw new NotFoundError(
			`Tag attachment (bookmark: ${bookmarkId}, tag: ${tagId}) not found.`,
		);
	}
};

/**
 * [タグ全置換] ブックマークのタグを新しいリストで全置換する
 * @param bookmarkId ブックマークID
 * @param tagIds 新しいタグIDのリスト
 * @param repo BookmarkTagRepository
 */
export const replaceTagsOnBookmark = async (
	bookmarkId: number,
	tagIds: number[],
	repo: BookmarkTagRepository,
): Promise<void> => {
	await repo.deleteTagsByBookmarkId(bookmarkId);
	await repo.attachTags(bookmarkId, tagIds);
};

/**
 * [タグ一括取得] 複数ブックマークIDに紐づくタグを一括取得してマップで返す
 * @param bookmarkIds ブックマークIDの配列
 * @param repo BookmarkTagRepository
 * @returns bookmark_idをキーとするタグ配列マップ
 */
export const getTagsByBookmarkIds = async (
	bookmarkIds: number[],
	repo: BookmarkTagRepository,
): Promise<Map<number, BookmarkTag[]>> => {
	const tagRows = await repo.findTagsByBookmarkIds(bookmarkIds);

	const map = new Map<number, BookmarkTag[]>();
	for (const row of tagRows) {
		const list = map.get(row.bookmark_id) ?? [];
		list.push(row.tag);
		map.set(row.bookmark_id, list);
	}
	return map;
};
