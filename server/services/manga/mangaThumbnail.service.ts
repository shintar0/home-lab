import { eq } from "drizzle-orm";
import sharp from "sharp";
import { mangas, mangaThumbnails } from "../../../db/schema/manga.js";
import type { MangaThumbnail } from "../../../types/manga.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { getObjectAsBuffer } from "../../lib/r2.js";

/**
 * [取得] 漫画のサムネイルを取得する
 * @param mangaId 漫画ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns サムネイルレコード
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const getMangaThumbnail = async (
	mangaId: number,
	db: typeof import("../../db.js").db,
): Promise<MangaThumbnail> => {
	const rows = await db
		.select()
		.from(mangaThumbnails)
		.where(eq(mangaThumbnails.manga_id, mangaId));
	if (rows.length === 0) {
		throw new NotFoundError(`Thumbnail for manga ID ${mangaId} not found.`);
	}
	return rows[0];
};

/**
 * [生成・保存] 指定ページをWebPに変換してDBへupsertする
 * R2から指定ページの画像を取得し、幅320pxに縮小後base64として保存する
 * @param mangaId 漫画ID
 * @param sourcePage サムネイルとして使用するページ番号（1始まり）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 保存されたサムネイルレコード
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const upsertMangaThumbnail = async (
	mangaId: number,
	sourcePage: number,
	db: typeof import("../../db.js").db,
): Promise<MangaThumbnail> => {
	// 漫画の存在確認とR2プレフィックス取得
	const mangaRows = await db
		.select()
		.from(mangas)
		.where(eq(mangas.id, mangaId));
	if (mangaRows.length === 0) {
		throw new NotFoundError(`Manga with ID ${mangaId} not found.`);
	}
	const manga = mangaRows[0];

	// R2から指定ページの画像を取得（例: manga/uuid/001.jpg）
	const page = String(sourcePage).padStart(3, "0");
	const imageBuffer = await getObjectAsBuffer(
		`${manga.r2_prefix}${page}.jpg`,
		process.env.R2_MEDIA_BUCKET,
	);

	// 幅320px・WebP・quality0.6 に変換してbase64化
	const webpBuffer = await sharp(imageBuffer)
		.resize({ width: 320, withoutEnlargement: true })
		.webp({ quality: 60 })
		.toBuffer();
	const base64 = webpBuffer.toString("base64");
	const thumbnail = `data:image/webp;base64,${base64}`;

	// 既存レコードがあれば更新、なければ挿入（upsert）
	const result = await db
		.insert(mangaThumbnails)
		.values({
			manga_id: mangaId,
			thumbnail,
			source_page: sourcePage,
		})
		.onConflictDoUpdate({
			target: mangaThumbnails.manga_id,
			set: {
				thumbnail,
				source_page: sourcePage,
				updated_at: new Date(),
			},
		})
		.returning();
	return result[0];
};

/**
 * [削除] 漫画のサムネイルを削除する
 * @param mangaId 漫画ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMangaThumbnail = async (
	mangaId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(mangaThumbnails)
		.where(eq(mangaThumbnails.manga_id, mangaId))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Thumbnail for manga ID ${mangaId} not found.`);
	}
};
