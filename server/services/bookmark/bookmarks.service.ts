import { and, eq, inArray } from "drizzle-orm";
import {
	bookmarkBookmarkTags,
	bookmarks,
	bookmarkTags,
} from "../../../db/schema/bookmark.js";
import type {
	Bookmark,
	BookmarkTag,
	BookmarkWithTags,
} from "../../../types/bookmark.js";
import type {
	BookmarkCreateInput,
	BookmarkUpdateInput,
} from "../../../validations/bookmark/bookmarks.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [内部ヘルパー] ブックマーク配列にタグを付けて返す
 */
const attachTagsToBookmarks = async (
	bookmarkRows: Bookmark[],
	db: typeof import("../../db.js").db,
): Promise<BookmarkWithTags[]> => {
	if (bookmarkRows.length === 0) return [];
	const ids = bookmarkRows.map((b) => b.id);
	const tagRows = await db
		.select({
			bookmark_id: bookmarkBookmarkTags.bookmark_id,
			tag: bookmarkTags,
		})
		.from(bookmarkBookmarkTags)
		.innerJoin(bookmarkTags, eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id))
		.where(inArray(bookmarkBookmarkTags.bookmark_id, ids))
		.orderBy(bookmarkTags.name);

	const tagsByBookmarkId = new Map<number, BookmarkTag[]>();
	for (const row of tagRows) {
		const list = tagsByBookmarkId.get(row.bookmark_id) ?? [];
		list.push(row.tag);
		tagsByBookmarkId.set(row.bookmark_id, list);
	}
	return bookmarkRows.map((b) => ({
		...b,
		tags: tagsByBookmarkId.get(b.id) ?? [],
	}));
};

/**
 * [一覧取得] ブックマーク一覧をタグ込みで取得（hidden フラグと tagId でフィルタリング）
 * @param hidden true のとき隠しブックマークのみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @param tagId 指定時はそのタグが付いたブックマークのみ返す
 * @returns タグ付きブックマークの配列
 */
export const getBookmarks = async (
	hidden: boolean,
	db: typeof import("../../db.js").db,
	tagId?: number,
): Promise<BookmarkWithTags[]> => {
	let bookmarkRows: Bookmark[];

	if (tagId !== undefined) {
		// タグIDでフィルタリング：bookmark_bookmark_tags との INNER JOIN で絞り込む
		const joined = await db
			.selectDistinct({ bookmark: bookmarks })
			.from(bookmarks)
			.innerJoin(
				bookmarkBookmarkTags,
				and(
					eq(bookmarkBookmarkTags.bookmark_id, bookmarks.id),
					eq(bookmarkBookmarkTags.tag_id, tagId),
				),
			)
			.where(eq(bookmarks.hidden, hidden))
			.orderBy(bookmarks.created_at);
		bookmarkRows = joined.map((r) => r.bookmark);
	} else {
		bookmarkRows = await db
			.select()
			.from(bookmarks)
			.where(eq(bookmarks.hidden, hidden))
			.orderBy(bookmarks.created_at);
	}

	return await attachTagsToBookmarks(bookmarkRows, db);
};

/**
 * [1件取得] ブックマークを1件取得
 * @param id ブックマークID
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグ付きブックマーク
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const getBookmarkById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<BookmarkWithTags> => {
	const rows = await db.select().from(bookmarks).where(eq(bookmarks.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Bookmark with ID ${id} not found.`);
	}
	const [result] = await attachTagsToBookmarks(rows, db);
	return result;
};

/**
 * [新規作成] ブックマークを新規作成（tag_ids が指定された場合はタグも同時に追加）
 * @param body リクエストボディ
 * @param meta OGPから取得したメタ情報（タイトル・サムネイル）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたタグ付きブックマーク
 */
export const createBookmark = async (
	body: BookmarkCreateInput,
	meta: { title: string | null; thumbnail_url: string | null },
	db: typeof import("../../db.js").db,
): Promise<BookmarkWithTags> => {
	// body に title/thumbnail_url が指定されている場合はそれを優先（iOSのWeb Share Targetで
	// ページタイトルが渡される場合など、クライアント側の情報がより正確なケースに対応）
	const title = body.title ?? meta.title;
	const thumbnail_url = body.thumbnail_url ?? meta.thumbnail_url;
	const [bookmark] = await db
		.insert(bookmarks)
		.values({
			url: body.url,
			title,
			thumbnail_url,
			hidden: body.hidden ?? false,
		})
		.returning();

	// tag_ids があればタグを一括追加
	if (body.tag_ids && body.tag_ids.length > 0) {
		await db
			.insert(bookmarkBookmarkTags)
			.values(
				body.tag_ids.map((tagId) => ({
					bookmark_id: bookmark.id,
					tag_id: tagId,
				})),
			)
			.onConflictDoNothing();
	}

	const [result] = await attachTagsToBookmarks([bookmark], db);
	return result;
};

/**
 * [更新] ブックマークを更新（tag_ids が指定された場合はタグを全置換）
 * @param id ブックマークID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたタグ付きブックマーク
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const updateBookmark = async (
	id: number,
	body: BookmarkUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<BookmarkWithTags> => {
	const result = await db
		.update(bookmarks)
		.set({
			url: body.url,
			title: body.title ?? null,
			thumbnail_url: body.thumbnail_url ?? null,
			...(body.hidden !== undefined ? { hidden: body.hidden } : {}),
			updated_at: new Date(),
		})
		.where(eq(bookmarks.id, id))
		.returning();

	if (result.length === 0) {
		throw new NotFoundError(`Bookmark with ID ${id} not found.`);
	}
	const [bookmark] = result;

	// tag_ids が指定された場合はタグを全置換（先に全削除してから再登録）
	if (body.tag_ids !== undefined) {
		await db
			.delete(bookmarkBookmarkTags)
			.where(eq(bookmarkBookmarkTags.bookmark_id, id));
		if (body.tag_ids && body.tag_ids.length > 0) {
			await db.insert(bookmarkBookmarkTags).values(
				body.tag_ids.map((tagId) => ({
					bookmark_id: id,
					tag_id: tagId,
				})),
			);
		}
	}

	const [updated] = await attachTagsToBookmarks([bookmark], db);
	return updated;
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
	// HTML文字列からタイトル・サムネイルを解析する共通処理
	const parseHtmlMeta = (
		html: string,
		baseUrl: string,
	): { title: string | null; thumbnail_url: string | null } => {
		// 2-stepアプローチ: まずproperty/name属性でタグ全体を取得し、そこからcontent属性を抽出
		// 属性の並び順・余分な属性（data-next-head等）に左右されずマッチできる
		const getMetaByProperty = (value: string): string | null => {
			const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
			const tag =
				html.match(
					new RegExp(`<meta\\b[^>]*\\bproperty=["']${escaped}["'][^>]*>`, "i"),
				)?.[0] ?? null;
			if (!tag) return null;
			return tag.match(/\bcontent=["']([^"']+)["']/i)?.[1] ?? null;
		};

		const getMetaByName = (value: string): string | null => {
			const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
			const tag =
				html.match(
					new RegExp(`<meta\\b[^>]*\\bname=["']${escaped}["'][^>]*>`, "i"),
				)?.[0] ?? null;
			if (!tag) return null;
			return tag.match(/\bcontent=["']([^"']+)["']/i)?.[1] ?? null;
		};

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

		// サイトのアイコン・ロゴ・ヘッダー画像をパスから除外する判定関数
		const isSiteAsset = (src: string): boolean => {
			const path = src.split("?")[0];
			// ファイル名にサイト装飾系キーワードが含まれる
			if (
				/\/(icon|logo|header|banner|avatar|favicon|sprite|badge|button|arrow|bg|background)[^/]*\.[a-z]{2,5}$/i.test(
					path,
				)
			)
				return true;
			// WordPress テーマ・一般的な UI アセットディレクトリ内の画像
			// （コンテンツ画像は /uploads/ 等に置かれるため themes/ 以下はサイト装飾とみなす）
			if (
				/\/(?:wp-content\/)?themes?\/|\/(?:assets|static|dist)\/(?:img|images?)\//i.test(
					path,
				)
			)
				return true;
			return false;
		};

		// 優先2: style="background-image: url(...)" — plyr 等の動画プレイヤーのポスター画像
		// &quot; エンティティおよび通常の引用符の両形式に対応。
		// html.match()（最初の1件のみ）では <style> ブロック内の CSS ルールが先に一致して
		// インラインスタイルが取れないため、matchAll で全件走査しサイトアセットを除外して最初の有効 URL を返す
		const bgImageFallback = (() => {
			const bgRegex =
				/background-image\s*:\s*url\(\s*(?:&quot;|["'])?([^"'&)\s]+)(?:&quot;|["'])?\s*\)/gi;
			for (const m of html.matchAll(bgRegex)) {
				const url = m[1];
				if (url && !isSiteAsset(url)) return url;
			}
			return null;
		})();

		// <img> 候補を走査するヘルパー（共通フィルタ: data:URL・小サイズ・サイトアイコン等を除外）
		const findImg = (predicate: (tag: string) => boolean): string | null => {
			const imgTags = [...html.matchAll(/<img\b[^>]+>/gi)];
			for (const m of imgTags) {
				const tag = m[0];
				if (!predicate(tag)) continue;
				const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
				if (!src || src.startsWith("data:")) continue;
				if (isSiteAsset(src)) continue;
				const widthVal = tag.match(/\bwidth=["']?(\d+)/i)?.[1];
				const heightVal = tag.match(/\bheight=["']?(\d+)/i)?.[1];
				if (widthVal && Number(widthVal) < 100) continue;
				if (heightVal && Number(heightVal) < 100) continue;
				return src;
			}
			return null;
		};

		// 優先3: <img loading="lazy" ...> — 遅延読込指定はコンテンツ画像である可能性が高い
		//        （ロゴ・ナビアイコン等は通常 loading="lazy" を持たない）
		const imgLazyFallback = findImg((tag) =>
			/\bloading=["']lazy["']/i.test(tag),
		);

		// 優先4: <img src="..."> — その他すべての img（ロゴ等が候補になりうる最終手段）
		const imgFallback = findImg(() => true);

		const rawImage =
			ogImageSecure ??
			ogImage ??
			twImage ??
			videoPoster ??
			bgImageFallback ??
			imgLazyFallback ??
			imgFallback ??
			// apple-touch-icon はサイトのホーム画面アイコンであり、コンテンツ画像が見つからない
			// 場合の最終手段としてのみ使用する
			appleTouchIcon ??
			null;
		// og:image URLはHTMLエンティティ（&amp; 等）が含まれる場合があるためデコードしてから解決
		const decodedImage = rawImage ? decodeHtmlEntities(rawImage) : null;
		// 相対パス・プロトコル省略URL（//cdn.example.com/img.jpg）を絶対URLに解決
		const thumbnail_url = decodedImage
			? resolveUrl(decodedImage, baseUrl)
			: null;

		return { title, thumbnail_url };
	};

	const fetchHtml = async (timeoutMs: number) => {
		const res = await fetch(url, {
			headers: {
				// ブラウザと同等のヘッダーを設定してボット検出・地域制限を回避
				"User-Agent":
					"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
				Accept:
					"text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
				"Accept-Language": "ja-JP,ja;q=0.9,en-US;q=0.8,en;q=0.7",
				"Upgrade-Insecure-Requests": "1",
				"sec-fetch-dest": "document",
				"sec-fetch-mode": "navigate",
				"sec-fetch-site": "none",
				"sec-fetch-user": "?1",
				"Cache-Control": "max-age=0",
			},
			redirect: "follow",
			signal: AbortSignal.timeout(timeoutMs),
		});
		if (!res.ok) return null;
		return { html: await res.text(), baseUrl: res.url };
	};

	try {
		const first = await fetchHtml(8000);
		if (!first) return { title: null, thumbnail_url: null };

		const firstResult = parseHtmlMeta(first.html, first.baseUrl);
		if (firstResult.thumbnail_url) return firstResult;

		// サムネイルが取得できなかった場合、遅延後に再試行。
		// JavaScript フレームワーク（Plyr 等）の SSR キャッシュ生成待ちや
		// ストリーミングレスポンスの完了待ちに対応するための措置。
		await new Promise<void>((resolve) => setTimeout(resolve, 700));
		const second = await fetchHtml(5000);
		if (!second) return firstResult;

		const secondResult = parseHtmlMeta(second.html, second.baseUrl);
		// タイトルは最初の取得結果を優先し、サムネイルは2回目で取れたものを使う
		return {
			title: firstResult.title ?? secondResult.title,
			thumbnail_url: secondResult.thumbnail_url,
		};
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
