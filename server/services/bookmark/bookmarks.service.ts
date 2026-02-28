import { eq } from "drizzle-orm";
import { bookmarks } from "../../../db/schema/bookmark.js";
import type { Bookmark } from "../../../types/bookmark.js";
import type {
	BookmarkCreateInput,
	BookmarkUpdateInput,
} from "../../../validations/bookmark/bookmarks.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] ブックマーク一覧を取得（hidden フラグで通常/隠しを切り替え）
 * @param hidden true のとき隠しブックマークのみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns ブックマークの配列
 */
export const getBookmarks = async (
	hidden: boolean,
	db: typeof import("../../db.js").db,
): Promise<Bookmark[]> => {
	return await db
		.select()
		.from(bookmarks)
		.where(eq(bookmarks.hidden, hidden))
		.orderBy(bookmarks.created_at);
};

/**
 * [1件取得] ブックマークを1件取得
 * @param id ブックマークID
 * @param db Drizzle ORMのDBインスタンス
 * @returns ブックマーク
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const getBookmarkById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Bookmark> => {
	const rows = await db.select().from(bookmarks).where(eq(bookmarks.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Bookmark with ID ${id} not found.`);
	}
	return rows[0];
};

/**
 * [新規作成] ブックマークを新規作成
 * @param body リクエストボディ
 * @param meta OGPから取得したメタ情報（タイトル・サムネイル）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたブックマーク
 */
export const createBookmark = async (
	body: BookmarkCreateInput,
	meta: { title: string | null; thumbnail_url: string | null },
	db: typeof import("../../db.js").db,
): Promise<Bookmark> => {
	const result = await db
		.insert(bookmarks)
		.values({
			url: body.url,
			title: meta.title,
			thumbnail_url: meta.thumbnail_url,
			tags: body.tags ?? null,
			hidden: body.hidden ?? false,
		})
		.returning();
	return result[0];
};

/**
 * [更新] ブックマークを更新（タイトル・タグ編集可）
 * @param id ブックマークID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたブックマーク
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const updateBookmark = async (
	id: number,
	body: BookmarkUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<Bookmark> => {
	const result = await db
		.update(bookmarks)
		.set({
			url: body.url,
			title: body.title ?? null,
			thumbnail_url: body.thumbnail_url ?? null,
			tags: body.tags ?? null,
			...(body.hidden !== undefined ? { hidden: body.hidden } : {}),
			updated_at: new Date(),
		})
		.where(eq(bookmarks.id, id))
		.returning();

	if (result.length === 0) {
		throw new NotFoundError(`Bookmark with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] ブックマークを削除
 * @param id ブックマークID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const deleteBookmark = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(bookmarks)
		.where(eq(bookmarks.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Bookmark with ID ${id} not found.`);
	}
};

/**
 * [メタ取得] URLからOGPタイトル・サムネイルを取得
 * @param url 対象URL
 * @returns タイトルとサムネイルURL（取得できない場合はnull）
 */
export const fetchUrlMeta = async (
	url: string,
): Promise<{ title: string | null; thumbnail_url: string | null }> => {
	try {
		const res = await fetch(url, {
			headers: {
				// 一般的なブラウザとして振る舞い、ブロックを回避
				"User-Agent":
					"Mozilla/5.0 (compatible; Homelab-Bot/1.0; +https://github.com)",
			},
			signal: AbortSignal.timeout(5000),
		});
		if (!res.ok) return { title: null, thumbnail_url: null };

		const html = await res.text();

		// og:title → <title> の優先順でタイトルを取得
		const ogTitle =
			html.match(
				/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
			)?.[1] ??
			html.match(
				/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
			)?.[1] ??
			null;
		const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? null;
		const title = ogTitle ?? titleTag ?? null;

		// og:image からサムネイルを取得
		const ogImage =
			html.match(
				/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
			)?.[1] ??
			html.match(
				/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
			)?.[1] ??
			null;

		return {
			title: title ? title.trim() : null,
			thumbnail_url: ogImage ?? null,
		};
	} catch {
		// フェッチ失敗時は空で返す（任意なのでエラーにしない）
		return { title: null, thumbnail_url: null };
	}
};
