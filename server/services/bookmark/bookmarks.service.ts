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
	// body に title/thumbnail_url が指定されている場合はそれを優先（iOSのWeb Share Targetで
	// ページタイトルが渡される場合など、クライアント側の情報がより正確なケースに対応）
	const title = body.title ?? meta.title;
	const thumbnail_url = body.thumbnail_url ?? meta.thumbnail_url;
	const result = await db
		.insert(bookmarks)
		.values({
			url: body.url,
			title,
			thumbnail_url,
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
				// 一般的なブラウザに近いUA・Accept を設定してボット検出を回避
				"User-Agent":
					"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
				Accept:
					"text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
				"Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
			},
			redirect: "follow",
			signal: AbortSignal.timeout(8000),
		});
		if (!res.ok) return { title: null, thumbnail_url: null };

		const html = await res.text();
		// リダイレクト後の最終URLを相対パス解決のベースとして使用
		const baseUrl = res.url;

		// property=... content=... と content=... property=... の両属性順序に対応
		const getMetaByProperty = (value: string): string | null =>
			html.match(
				new RegExp(
					`<meta[^>]+property=["']${value}["'][^>]+content=["']([^"']+)["']`,
					"i",
				),
			)?.[1] ??
			html.match(
				new RegExp(
					`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${value}["']`,
					"i",
				),
			)?.[1] ??
			null;

		const getMetaByName = (value: string): string | null =>
			html.match(
				new RegExp(
					`<meta[^>]+name=["']${value}["'][^>]+content=["']([^"']+)["']`,
					"i",
				),
			)?.[1] ??
			html.match(
				new RegExp(
					`<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${value}["']`,
					"i",
				),
			)?.[1] ??
			null;

		// タイトル: og:title → twitter:title → <title> の優先順
		const ogTitle = getMetaByProperty("og:title");
		const twTitle = getMetaByName("twitter:title");
		const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? null;
		const rawTitle = ogTitle ?? twTitle ?? titleTag ?? null;
		const title = rawTitle ? decodeHtmlEntities(rawTitle.trim()) : null;

		// 画像: og:image:secure_url → og:image → twitter:image → apple-touch-icon の優先順
		const ogImageSecure = getMetaByProperty("og:image:secure_url");
		const ogImage = getMetaByProperty("og:image");
		const twImage = getMetaByName("twitter:image");
		const appleTouchIcon =
			html.match(
				/<link[^>]+rel=["']apple-touch-icon["'][^>]+href=["']([^"']+)["']/i,
			)?.[1] ??
			html.match(
				/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']apple-touch-icon["']/i,
			)?.[1] ??
			null;

		// フォールバック: メタタグに画像がない場合、ページ内の動画・画像要素から候補を探す
		// 優先1: <video poster="..."> — 動画の明示的なポスター画像
		const videoPoster =
			html.match(/<video\b[^>]+poster=["']([^"']+)["']/i)?.[1] ?? null;

		// 優先2: <img src="..."> — data:URL や明示的に小さいサイズ（アイコン・トラッキングピクセル）は除外
		const imgFallback = (() => {
			const imgTags = [...html.matchAll(/<img\b[^>]+>/gi)];
			for (const m of imgTags) {
				const tag = m[0];
				const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
				if (!src || src.startsWith("data:")) continue;
				const widthVal = tag.match(/\bwidth=["']?(\d+)/i)?.[1];
				const heightVal = tag.match(/\bheight=["']?(\d+)/i)?.[1];
				if (widthVal && Number(widthVal) < 100) continue;
				if (heightVal && Number(heightVal) < 100) continue;
				return src;
			}
			return null;
		})();

		const rawImage =
			ogImageSecure ??
			ogImage ??
			twImage ??
			appleTouchIcon ??
			videoPoster ??
			imgFallback ??
			null;
		// 相対パス・プロトコル省略URL（//cdn.example.com/img.jpg）を絶対URLに解決
		const thumbnail_url = rawImage ? resolveUrl(rawImage, baseUrl) : null;

		return { title, thumbnail_url };
	} catch {
		// フェッチ失敗時は空で返す（任意なのでエラーにしない）
		return { title: null, thumbnail_url: null };
	}
};

/** HTMLエンティティを簡易デコード（タイトルに &amp; などが含まれる場合に対応） */
function decodeHtmlEntities(text: string): string {
	return text
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&nbsp;/g, " ")
		.replace(/&#(\d+);/g, (_, code: string) =>
			String.fromCharCode(Number(code)),
		)
		.replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
			String.fromCharCode(parseInt(hex, 16)),
		);
}

/** 相対URL・プロトコル省略URL（//cdn.example.com/img）を絶対URLに解決 */
function resolveUrl(url: string, base: string): string {
	try {
		return new URL(url, base).href;
	} catch {
		return url;
	}
}
