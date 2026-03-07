import { writeFileSync } from "node:fs";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { movies } from "../../../db/schema/movie.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	deleteMovieThumbnail,
	getMovieThumbnail,
	upsertMovieThumbnail,
} from "./movieThumbnail.controller.js";

// R2アクセスはインフラ依存のためモック化
vi.mock("../../lib/r2.js", () => ({
	getInternalPresignedUrl: vi
		.fn()
		.mockResolvedValue("https://mock-r2.internal/movie/test.mp4?sig=xxx"),
}));

// ffmpegはサーバー環境依存のためモック化（outputPathにフェイクJPEGを書き出す）
vi.mock("node:child_process", () => ({
	execFile: vi.fn(
		(
			_cmd: string,
			args: string[],
			// biome-ignore lint/suspicious/noExplicitAny: テストのモックコールバックのため許容
			callback: (...a: any[]) => void,
		) => {
			// 最後の引数が出力ファイルパス
			const outPath = args[args.length - 1];
			writeFileSync(outPath, Buffer.from("fake-jpeg-data"));
			callback(null, "", "");
		},
	),
}));

// sharpはネイティブモジュールのためモック化
vi.mock("sharp", () => ({
	default: vi.fn(() => ({
		resize: vi.fn().mockReturnThis(),
		webp: vi.fn().mockReturnThis(),
		toBuffer: vi.fn().mockResolvedValue(Buffer.from("fake-webp-data")),
	})),
}));

const app = express();
app.use(express.json());

app.get("/api/movie/:id/thumbnail", asyncHandler(getMovieThumbnail));
app.post("/api/movie/:id/thumbnail", asyncHandler(upsertMovieThumbnail));
app.delete("/api/movie/:id/thumbnail", asyncHandler(deleteMovieThumbnail));
app.use(errorHandler);

/** テスト用動画の基本データ */
const baseMovie = {
	title: "サムネイルテスト動画",
	r2_key: "movie/thumb-test.mp4",
	duration_sec: 120,
};

describe("movie.movieThumbnail.controller", () => {
	let movieId: number;

	beforeEach(async () => {
		// テスト用動画を挿入してIDを取得
		const [movie] = await db.insert(movies).values(baseMovie).returning();
		movieId = movie.id;
	});

	describe("GET /api/movie/:id/thumbnail", () => {
		it("サムネイルが未設定の場合404を返す", async () => {
			const res = await request(app).get(`/api/movie/${movieId}/thumbnail`);
			expect(res.status).toBe(404);
		});

		it("サムネイルが設定済みの場合取得できる", async () => {
			// 先にサムネイルを設定する
			await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: 10 });

			const res = await request(app).get(`/api/movie/${movieId}/thumbnail`);
			expect(res.status).toBe(200);
			expect(res.body.movie_id).toBe(movieId);
			expect(res.body.source_sec).toBe(10);
			// base64 WebPのdata URIが返ること
			expect(res.body.thumbnail).toContain("data:image/webp;base64,");
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).get("/api/movie/abc/thumbnail");
			expect(res.status).toBe(400);
		});

		it("存在しない動画IDで404を返す", async () => {
			const res = await request(app).get("/api/movie/99999/thumbnail");
			expect(res.status).toBe(404);
		});
	});

	describe("POST /api/movie/:id/thumbnail", () => {
		it("サムネイルを新規生成して201を返す（crop_position省略時はpillarboxがデフォルト）", async () => {
			const res = await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: 15.5 });
			expect(res.status).toBe(201);
			expect(res.body.movie_id).toBe(movieId);
			// 小数点の秒数が保持されること
			expect(res.body.source_sec).toBeCloseTo(15.5);
			expect(res.body.thumbnail).toContain("data:image/webp;base64,");
			// デフォルトは pillarbox
			expect(res.body.crop_position).toBe("pillarbox");
		});

		it.each([
			"pillarbox",
			"letterbox",
		] as const)("crop_position=%sを指定して201を返す", async (cropPosition) => {
			const res = await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: 5, crop_position: cropPosition });
			expect(res.status).toBe(201);
			expect(res.body.crop_position).toBe(cropPosition);
		});

		it("無効なcrop_positionで400を返す", async () => {
			const res = await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: 5, crop_position: "middle" });
			expect(res.status).toBe(400);
		});

		it("サムネイルを上書き（upsert）して201を返す", async () => {
			// 1回目：10秒・pillarbox で設定
			await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: 10, crop_position: "pillarbox" });

			// 2回目：30秒・letterbox で上書き
			const res = await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: 30, crop_position: "letterbox" });
			expect(res.status).toBe(201);
			expect(res.body.source_sec).toBeCloseTo(30);
			expect(res.body.crop_position).toBe("letterbox");
		});

		it("source_sec未指定で400を返す", async () => {
			const res = await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({});
			expect(res.status).toBe(400);
		});

		it("source_secに負の値を指定すると400を返す", async () => {
			const res = await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: -1 });
			expect(res.status).toBe(400);
		});

		it("存在しない動画IDで404を返す", async () => {
			const res = await request(app)
				.post("/api/movie/99999/thumbnail")
				.send({ source_sec: 10 });
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/movie/:id/thumbnail", () => {
		it("サムネイルを削除して204を返す", async () => {
			// 先にサムネイルを設定する
			await request(app)
				.post(`/api/movie/${movieId}/thumbnail`)
				.send({ source_sec: 10 });

			const res = await request(app).delete(`/api/movie/${movieId}/thumbnail`);
			expect(res.status).toBe(204);
		});

		it("サムネイルが存在しない場合404を返す", async () => {
			const res = await request(app).delete(`/api/movie/${movieId}/thumbnail`);
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).delete("/api/movie/abc/thumbnail");
			expect(res.status).toBe(400);
		});
	});
});
