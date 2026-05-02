import type { MangaThumbnail } from "../../../types/manga.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { getObjectAsBuffer } from "../../lib/r2.js";
import type { MangaThumbnailRepository } from "../../repositories/manga/mangaThumbnail.repository.js";

/**
 * [取得] 漫画のサムネイルを取得する
 * @param mangaId 漫画ID
 * @param repo MangaThumbnailRepository
 * @returns サムネイルレコード
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const getMangaThumbnail = async (
	mangaId: number,
	repo: MangaThumbnailRepository,
): Promise<MangaThumbnail> => {
	const result = await repo.findByMangaId(mangaId);
	if (!result) {
		throw new NotFoundError(`Thumbnail for manga ID ${mangaId} not found.`);
	}
	return result;
};

/**
 * [生成・保存] 指定ページをWebPに変換してDBへupsertする
 * R2から指定ページの画像を取得し、幅320pxに縮小後base64として保存する
 * @param mangaId 漫画ID
 * @param sourcePage サムネイルとして使用するページ番号（1始まり）
 * @param repo MangaThumbnailRepository
 * @returns 保存されたサムネイルレコード
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const upsertMangaThumbnail = async (
	mangaId: number,
	sourcePage: number,
	repo: MangaThumbnailRepository,
): Promise<MangaThumbnail> => {
	const manga = await repo.findMangaById(mangaId);
	if (!manga) {
		throw new NotFoundError(`Manga with ID ${mangaId} not found.`);
	}

	// R2から指定ページの画像を取得（例: manga/uuid/001.jpg）
	const page = String(sourcePage).padStart(3, "0");
	const imageBuffer = await getObjectAsBuffer(
		`${manga.r2_prefix}${page}.jpg`,
		process.env.R2_MEDIA_BUCKET,
	);

	// 幅320px・WebP・quality0.6 に変換してbase64化（sharpは起動時ロードで31MB消費するため遅延ロード）
	const sharp = (await import("sharp")).default;
	const webpBuffer = await sharp(imageBuffer)
		.resize({ width: 320, withoutEnlargement: true })
		.webp({ quality: 60 })
		.toBuffer();
	const base64 = webpBuffer.toString("base64");
	const thumbnail = `data:image/webp;base64,${base64}`;

	return repo.upsert(mangaId, thumbnail, sourcePage);
};

/**
 * [削除] 漫画のサムネイルを削除する
 * @param mangaId 漫画ID
 * @param repo MangaThumbnailRepository
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMangaThumbnail = async (
	mangaId: number,
	repo: MangaThumbnailRepository,
): Promise<void> => {
	const deleted = await repo.delete(mangaId);
	if (!deleted) {
		throw new NotFoundError(`Thumbnail for manga ID ${mangaId} not found.`);
	}
};
