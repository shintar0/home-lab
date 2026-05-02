import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type { MovieThumbnail } from "../../../types/movie.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { getInternalPresignedUrl } from "../../lib/r2.js";
import type { MovieThumbnailRepository } from "../../repositories/movie/movieThumbnail.repository.js";

const execFileAsync = promisify(execFile);

/** [取得] 動画のサムネイルを取得する */
export const getMovieThumbnail = async (
	movieId: number,
	repo: MovieThumbnailRepository,
): Promise<MovieThumbnail> => {
	const thumbnail = await repo.findByMovieId(movieId);
	if (!thumbnail) {
		throw new NotFoundError(`Thumbnail for movie ID ${movieId} not found.`);
	}
	return thumbnail;
};

/** サムネイルの余白入れ方向（pillarbox=左右余白／letterbox=上下余白） */
export type CropPosition = "pillarbox" | "letterbox";

/**
 * [生成・保存] 指定秒数のフレームを320×180px WebPに変換してDBへupsertする
 * ffmpegで指定秒のフレームを抽出し、16:9（320×180px）にクロップ後base64として保存する
 */
export const upsertMovieThumbnail = async (
	movieId: number,
	sourceSec: number,
	cropPosition: CropPosition,
	repo: MovieThumbnailRepository,
): Promise<MovieThumbnail> => {
	const movie = await repo.findMovieById(movieId);
	if (!movie) {
		throw new NotFoundError(`Movie with ID ${movieId} not found.`);
	}

	// サーバー内部からアクセス可能な署名付きURLを生成（ffmpeg用）
	const videoUrl = await getInternalPresignedUrl(
		movie.r2_key,
		undefined,
		process.env.R2_MEDIA_BUCKET,
	);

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

		// sharp で 320×180px（16:9）に変換してWebP quality60 に変換してbase64化
		// fit: "contain" + 黒背景で元のアスペクト比を崩さずに余白を埋める
		// pillarbox: 動画が16:9より縦長の場合に左右に黒帯が入る
		// letterbox: 動画が16:9より横長の場合に上下に黒帯が入る
		// sharpは起動時ロードで31MB消費するため遅延ロード
		const sharp = (await import("sharp")).default;
		const webpBuffer = await sharp(tmpPath)
			.resize({
				width: 320,
				height: 180,
				fit: "contain",
				background: { r: 0, g: 0, b: 0, alpha: 1 },
			})
			.webp({ quality: 60 })
			.toBuffer();
		const base64 = webpBuffer.toString("base64");
		const thumbnail = `data:image/webp;base64,${base64}`;

		return repo.upsert({
			movie_id: movieId,
			thumbnail,
			source_sec: sourceSec,
			crop_position: cropPosition,
		});
	} finally {
		// 一時ファイルを確実に削除する
		await unlink(tmpPath).catch(() => undefined);
	}
};

/** [削除] 動画のサムネイルを削除する */
export const deleteMovieThumbnail = async (
	movieId: number,
	repo: MovieThumbnailRepository,
): Promise<void> => {
	const deleted = await repo.deleteByMovieId(movieId);
	if (!deleted) {
		throw new NotFoundError(`Thumbnail for movie ID ${movieId} not found.`);
	}
};
