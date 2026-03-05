import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { movies, movieThumbnails } from "../../../db/schema/movie.js";
import type { MovieThumbnail } from "../../../types/movie.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { getInternalPresignedUrl } from "../../lib/r2.js";

const execFileAsync = promisify(execFile);

/**
 * [取得] 動画のサムネイルを取得する
 * @param movieId 動画ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns サムネイルレコード
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const getMovieThumbnail = async (
	movieId: number,
	db: typeof import("../../db.js").db,
): Promise<MovieThumbnail> => {
	const rows = await db
		.select()
		.from(movieThumbnails)
		.where(eq(movieThumbnails.movie_id, movieId));
	if (rows.length === 0) {
		throw new NotFoundError(`Thumbnail for movie ID ${movieId} not found.`);
	}
	return rows[0];
};

/**
 * [生成・保存] 指定秒数のフレームをWebPに変換してDBへupsertする
 * ffmpegで指定秒のフレームを抽出し、幅320pxに縮小後base64として保存する
 * @param movieId 動画ID
 * @param sourceSec サムネイルとして使用する秒数（小数点対応）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 保存されたサムネイルレコード
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const upsertMovieThumbnail = async (
	movieId: number,
	sourceSec: number,
	db: typeof import("../../db.js").db,
): Promise<MovieThumbnail> => {
	// 動画の存在確認とR2キー取得
	const movieRows = await db
		.select()
		.from(movies)
		.where(eq(movies.id, movieId));
	if (movieRows.length === 0) {
		throw new NotFoundError(`Movie with ID ${movieId} not found.`);
	}
	const movie = movieRows[0];

	// サーバー内部からアクセス可能な署名付きURLを生成（ffmpeg用）
	const videoUrl = await getInternalPresignedUrl(movie.r2_key);

	// ffmpegで指定秒のフレームを一時ファイルに抽出
	// -ss: シーク位置（入力前指定で高速）、-vframes 1: 1フレームのみ
	const tmpPath = join(tmpdir(), `movie-thumb-${randomUUID()}.jpg`);
	try {
		await execFileAsync("ffmpeg", [
			"-y",
			"-ss",
			String(sourceSec),
			"-i",
			videoUrl,
			"-vframes",
			"1",
			"-q:v",
			"2",
			tmpPath,
		]);

		// sharp で幅320px・WebP・quality0.6 に変換してbase64化
		const webpBuffer = await sharp(tmpPath)
			.resize({ width: 320, withoutEnlargement: true })
			.webp({ quality: 60 })
			.toBuffer();
		const base64 = webpBuffer.toString("base64");
		const thumbnail = `data:image/webp;base64,${base64}`;

		// 既存レコードがあれば更新、なければ挿入（upsert）
		const result = await db
			.insert(movieThumbnails)
			.values({
				movie_id: movieId,
				thumbnail,
				source_sec: sourceSec,
			})
			.onConflictDoUpdate({
				target: movieThumbnails.movie_id,
				set: {
					thumbnail,
					source_sec: sourceSec,
					updated_at: new Date(),
				},
			})
			.returning();
		return result[0];
	} finally {
		// 一時ファイルを確実に削除する
		await unlink(tmpPath).catch(() => undefined);
	}
};

/**
 * [削除] 動画のサムネイルを削除する
 * @param movieId 動画ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMovieThumbnail = async (
	movieId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(movieThumbnails)
		.where(eq(movieThumbnails.movie_id, movieId))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Thumbnail for movie ID ${movieId} not found.`);
	}
};
