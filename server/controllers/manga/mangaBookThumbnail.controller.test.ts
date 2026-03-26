import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { mangaBooks, mangaBookThumbnails } from "../../../db/schema/manga.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	deleteMangaBookThumbnail,
	getMangaBookThumbnail,
	upsertMangaBookThumbnail,
} from "./mangaBookThumbnail.controller.js";

const app = express();
app.use(express.json());

app.get(
	"/api/manga/books/:bookId/thumbnail",
	asyncHandler(getMangaBookThumbnail),
);
app.post(
	"/api/manga/books/:bookId/thumbnail",
	asyncHandler(upsertMangaBookThumbnail),
);
app.delete(
	"/api/manga/books/:bookId/thumbnail",
	asyncHandler(deleteMangaBookThumbnail),
);
app.use(errorHandler);

const SAMPLE_THUMBNAIL =
	"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("manga.mangaBookThumbnail.controller", () => {
	let bookId: number;

	beforeEach(async () => {
		// サムネイル → 単行本の順で削除（外部キー制約）
		await db.delete(mangaBookThumbnails);
		await db.delete(mangaBooks);
		const [book] = await db
			.insert(mangaBooks)
			.values({ name: "テスト単行本" })
			.returning();
		bookId = book.id;
	});

	describe("GET /api/manga/books/:bookId/thumbnail", () => {
		it("サムネイルが未登録の場合 null を返す", async () => {
			const res = await request(app).get(
				`/api/manga/books/${bookId}/thumbnail`,
			);
			expect(res.status).toBe(200);
			expect(res.body).toBeNull();
		});

		it("登録済みサムネイルを返す", async () => {
			await db
				.insert(mangaBookThumbnails)
				.values({ book_id: bookId, thumbnail: SAMPLE_THUMBNAIL });
			const res = await request(app).get(
				`/api/manga/books/${bookId}/thumbnail`,
			);
			expect(res.status).toBe(200);
			expect(res.body.thumbnail).toBe(SAMPLE_THUMBNAIL);
			expect(res.body.book_id).toBe(bookId);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).get("/api/manga/books/abc/thumbnail");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/manga/books/:bookId/thumbnail", () => {
		it("サムネイルを新規登録して201を返す", async () => {
			const res = await request(app)
				.post(`/api/manga/books/${bookId}/thumbnail`)
				.send({ thumbnail: SAMPLE_THUMBNAIL });
			expect(res.status).toBe(201);
			expect(res.body.thumbnail).toBe(SAMPLE_THUMBNAIL);
			expect(res.body.book_id).toBe(bookId);
		});

		it("既存サムネイルを上書き更新して201を返す", async () => {
			await db
				.insert(mangaBookThumbnails)
				.values({ book_id: bookId, thumbnail: SAMPLE_THUMBNAIL });
			const newThumbnail =
				"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAASABIAAD/";
			const res = await request(app)
				.post(`/api/manga/books/${bookId}/thumbnail`)
				.send({ thumbnail: newThumbnail });
			expect(res.status).toBe(201);
			expect(res.body.thumbnail).toBe(newThumbnail);
		});

		it("thumbnailが空で400を返す", async () => {
			const res = await request(app)
				.post(`/api/manga/books/${bookId}/thumbnail`)
				.send({ thumbnail: "" });
			expect(res.status).toBe(400);
		});

		it("thumbnailが未指定で400を返す", async () => {
			const res = await request(app)
				.post(`/api/manga/books/${bookId}/thumbnail`)
				.send({});
			expect(res.status).toBe(400);
		});

		it("存在しない単行本IDで404を返す", async () => {
			const res = await request(app)
				.post("/api/manga/books/99999/thumbnail")
				.send({ thumbnail: SAMPLE_THUMBNAIL });
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app)
				.post("/api/manga/books/abc/thumbnail")
				.send({ thumbnail: SAMPLE_THUMBNAIL });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/manga/books/:bookId/thumbnail", () => {
		it("サムネイルを削除して204を返す", async () => {
			await db
				.insert(mangaBookThumbnails)
				.values({ book_id: bookId, thumbnail: SAMPLE_THUMBNAIL });
			const res = await request(app).delete(
				`/api/manga/books/${bookId}/thumbnail`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないサムネイルで404を返す", async () => {
			const res = await request(app).delete(
				`/api/manga/books/${bookId}/thumbnail`,
			);
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).delete("/api/manga/books/abc/thumbnail");
			expect(res.status).toBe(400);
		});
	});
});
