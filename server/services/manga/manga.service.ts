import { and, eq } from "drizzle-orm";
import { mangas } from "../../../db/schema/manga.js";
import type { Manga, MangaDetail } from "../../../types/manga.js";
import type {
	MangaCreateInput,
	MangaUpdateInput,
} from "../../../validations/manga/manga.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { deleteObjects, getPresignedUrl } from "../../lib/r2.js";

/**
 * [一覧取得] 漫画一覧を作成日順で取得（hidden/super_secret フラグで表示コンテンツを切り替え）
 * @param hidden true のとき隠し漫画のみ返す
 * @param superSecret true のときスーパーシークレット漫画のみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns 漫画の配列
 */
export const getMangas = async (
	hidden: boolean,
	superSecret: boolean,
	db: typeof import("../../db.js").db,
): Promise<Manga[]> => {
	// super_secret=true の場合はスーパーシークレット漫画のみ、
	// hidden=true の場合は隠し漫画のみ、それ以外は通常漫画
	const condition = superSecret
		? eq(mangas.super_secret, true)
		: hidden
			? eq(mangas.hidden, true)
			: and(eq(mangas.hidden, false), eq(mangas.super_secret, false));
	return await db
		.select()
		.from(mangas)
		.where(condition)
		.orderBy(mangas.created_at);
};

/**
 * [1件取得] 漫画を1件取得し、全ページの署名付きURLを生成して返す
 * @param id 漫画ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 漫画詳細（page_urlsを含む）
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const getMangaById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<MangaDetail> => {
	const rows = await db.select().from(mangas).where(eq(mangas.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	const manga = rows[0];

	// ページ番号を3桁ゼロパディングして署名付きURLを並列生成
	const page_urls = await Promise.all(
		Array.from({ length: manga.page_count }, (_, i) => {
			const page = String(i + 1).padStart(3, "0");
			return getPresignedUrl(`${manga.r2_prefix}${page}.jpg`);
		}),
	);
	return { ...manga, page_urls };
};

/**
 * [新規作成] 漫画を新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された漫画
 */
export const createManga = async (
	body: MangaCreateInput,
	db: typeof import("../../db.js").db,
): Promise<Manga> => {
	const result = await db
		.insert(mangas)
		.values({
			title: body.title,
			r2_prefix: body.r2_prefix,
			page_count: body.page_count,
			thumbnail_key: body.thumbnail_key ?? null,
			hidden: body.hidden ?? false,
			super_secret: body.super_secret ?? false,
		})
		.returning();
	return result[0];
};

/**
 * [更新] 漫画のメタデータを更新
 * @param id 漫画ID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された漫画
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const updateManga = async (
	id: number,
	body: MangaUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<Manga> => {
	const result = await db
		.update(mangas)
		.set({ ...body, updated_at: new Date() })
		.where(eq(mangas.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 漫画をDBから削除し、R2の全ページファイルも即時削除する
 * @param id 漫画ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const deleteManga = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(mangas).where(eq(mangas.id, id)).returning();
	if (result.length === 0) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	const { r2_prefix, page_count } = result[0];
	// DB削除後、R2の全ページファイルを一括削除する
	const keys = Array.from({ length: page_count }, (_, i) => {
		const page = String(i + 1).padStart(3, "0");
		return `${r2_prefix}${page}.jpg`;
	});
	await deleteObjects(keys);
};
