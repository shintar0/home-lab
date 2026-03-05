import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mangas } from "../../../db/schema/manga.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	deleteMangaThumbnail,
	getMangaThumbnail,
	upsertMangaThumbnail,
} from "./mangaThumbnail.controller.js";

// R2アクセスはインフラ依存のためモック化
vi.mock("../../lib/r2.js", () => ({
	getObjectAsBuffer: vi.fn().mockResolvedValue(Buffer.from("fake-image-data")),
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

app.get("/api/manga/:id/thumbnail", asyncHandler(getMangaThumbnail));
app.post("/api/manga/:id/thumbnail", asyncHandler(upsertMangaThumbnail));
app.delete("/api/manga/:id/thumbnail", asyncHandler(deleteMangaThumbnail));
app.use(errorHandler);

/** テスト用漫画の基本データ */
const baseManga = {
	title: "サムネイルテスト漫画",
	r2_prefix: "manga/thumb-test/",
	page_count: 5,
};

describe("manga.mangaThumbnail.controller", () => {
	let mangaId: number;

	beforeEach(async () => {
		// テスト用漫画を挿入してIDを取得
		const [manga] = await db.insert(mangas).values(baseManga).returning();
		mangaId = manga.id;
	});

	describe("GET /api/manga/:id/thumbnail", () => {
		it("サムネイルが未設定の場合404を返す", async () => {
			const res = await request(app).get(`/api/manga/${mangaId}/thumbnail`);
			expect(res.status).toBe(404);
		});

		it("サムネイルが設定済みの場合取得できる", async () => {
			// 先にサムネイルを設定する
			await request(app)
				.post(`/api/manga/${mangaId}/thumbnail`)
				.send({ source_page: 1 });

			const res = await request(app).get(`/api/manga/${mangaId}/thumbnail`);
			expect(res.status).toBe(200);
			expect(res.body.manga_id).toBe(mangaId);
			expect(res.body.source_page).toBe(1);
			// base64 WebPのdata URIが返ること
			expect(res.body.thumbnail).toContain("data:image/webp;base64,");
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).get("/api/manga/abc/thumbnail");
			expect(res.status).toBe(400);
		});

		it("存在しない漫画IDで404を返す", async () => {
			const res = await request(app).get("/api/manga/99999/thumbnail");
			expect(res.status).toBe(404);
		});
	});

	describe("POST /api/manga/:id/thumbnail", () => {
		it("サムネイルを新規生成して201を返す", async () => {
			const res = await request(app)
				.post(`/api/manga/${mangaId}/thumbnail`)
				.send({ source_page: 3 });
			expect(res.status).toBe(201);
			expect(res.body.manga_id).toBe(mangaId);
			expect(res.body.source_page).toBe(3);
			expect(res.body.thumbnail).toContain("data:image/webp;base64,");
		});

		it("サムネイルを上書き（upsert）して201を返す", async () => {
			// 1回目：ページ1で設定
			await request(app)
				.post(`/api/manga/${mangaId}/thumbnail`)
				.send({ source_page: 1 });

			// 2回目：ページ2で上書き
			const res = await request(app)
				.post(`/api/manga/${mangaId}/thumbnail`)
				.send({ source_page: 2 });
			expect(res.status).toBe(201);
			expect(res.body.source_page).toBe(2);
		});

		it("source_page未指定で400を返す", async () => {
			const res = await request(app)
				.post(`/api/manga/${mangaId}/thumbnail`)
				.send({});
			expect(res.status).toBe(400);
		});

		it("存在しない漫画IDで404を返す", async () => {
			const res = await request(app)
				.post("/api/manga/99999/thumbnail")
				.send({ source_page: 1 });
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/manga/:id/thumbnail", () => {
		it("サムネイルを削除して204を返す", async () => {
			// 先にサムネイルを設定する
			await request(app)
				.post(`/api/manga/${mangaId}/thumbnail`)
				.send({ source_page: 1 });

			const res = await request(app).delete(`/api/manga/${mangaId}/thumbnail`);
			expect(res.status).toBe(204);
		});

		it("サムネイルが存在しない場合404を返す", async () => {
			const res = await request(app).delete(`/api/manga/${mangaId}/thumbnail`);
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).delete("/api/manga/abc/thumbnail");
			expect(res.status).toBe(400);
		});
	});
});
