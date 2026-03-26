import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	mangaAuthors,
	mangaBooks,
	mangaCircles,
} from "../../../db/schema/manga.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createMangaBook,
	deleteMangaBook,
	getAllMangaBooks,
	updateMangaBook,
} from "./mangaBook.controller.js";

const app = express();
app.use(express.json());

app.get("/api/manga/books", asyncHandler(getAllMangaBooks));
app.post("/api/manga/books", asyncHandler(createMangaBook));
app.put("/api/manga/books/:bookId", asyncHandler(updateMangaBook));
app.delete("/api/manga/books/:bookId", asyncHandler(deleteMangaBook));
app.use(errorHandler);

describe("manga.mangaBook.controller", () => {
	beforeEach(async () => {
		// 外部キー制約のため books → authors/circles の順で削除
		await db.delete(mangaBooks);
		await db.delete(mangaAuthors);
		await db.delete(mangaCircles);
	});

	describe("GET /api/manga/books", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/manga/books");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("単行本一覧を名前順で返す", async () => {
			await db
				.insert(mangaBooks)
				.values([{ name: "単行本B" }, { name: "単行本A" }]);
			const res = await request(app).get("/api/manga/books");
			expect(res.status).toBe(200);
			expect(res.body).toHaveLength(2);
			// 名前のASCIIプレフィックス部分でソートされていることを確認
			const names: string[] = res.body.map((b: { name: string }) => b.name);
			expect(names).toEqual([...names].sort());
		});
	});

	describe("POST /api/manga/books", () => {
		it("単行本を新規作成して201を返す", async () => {
			const res = await request(app)
				.post("/api/manga/books")
				.send({ name: "新規単行本" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("新規単行本");
			expect(res.body.id).toBeDefined();
		});

		it("作者・サークルを紐づけて作成できる", async () => {
			const [author] = await db
				.insert(mangaAuthors)
				.values({ name: "テスト作者" })
				.returning();
			const [circle] = await db
				.insert(mangaCircles)
				.values({ name: "テストサークル" })
				.returning();
			const res = await request(app).post("/api/manga/books").send({
				name: "紐づけ単行本",
				author_id: author.id,
				circle_id: circle.id,
			});
			expect(res.status).toBe(201);
			expect(res.body.author_id).toBe(author.id);
			expect(res.body.circle_id).toBe(circle.id);
		});

		it("nameが空で400を返す", async () => {
			const res = await request(app)
				.post("/api/manga/books")
				.send({ name: "" });
			expect(res.status).toBe(400);
		});

		it("nameが未指定で400を返す", async () => {
			const res = await request(app).post("/api/manga/books").send({});
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/manga/books/:bookId", () => {
		it("単行本の名前を更新できる", async () => {
			const [book] = await db
				.insert(mangaBooks)
				.values({ name: "更新前" })
				.returning();
			const res = await request(app)
				.put(`/api/manga/books/${book.id}`)
				.send({ name: "更新後" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("更新後");
		});

		it("author_id・circle_idを更新できる", async () => {
			const [author] = await db
				.insert(mangaAuthors)
				.values({ name: "作者A" })
				.returning();
			const [circle] = await db
				.insert(mangaCircles)
				.values({ name: "サークルA" })
				.returning();
			const [book] = await db
				.insert(mangaBooks)
				.values({ name: "更新対象" })
				.returning();
			const res = await request(app)
				.put(`/api/manga/books/${book.id}`)
				.send({ author_id: author.id, circle_id: circle.id });
			expect(res.status).toBe(200);
			expect(res.body.author_id).toBe(author.id);
			expect(res.body.circle_id).toBe(circle.id);
		});

		it("author_id=nullで紐づけを解除できる", async () => {
			const [author] = await db
				.insert(mangaAuthors)
				.values({ name: "解除対象の作者" })
				.returning();
			const [book] = await db
				.insert(mangaBooks)
				.values({ name: "紐づけ解除テスト", author_id: author.id })
				.returning();
			const res = await request(app)
				.put(`/api/manga/books/${book.id}`)
				.send({ author_id: null });
			expect(res.status).toBe(200);
			expect(res.body.author_id).toBeNull();
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app)
				.put("/api/manga/books/99999")
				.send({ name: "不在" });
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app)
				.put("/api/manga/books/abc")
				.send({ name: "不正ID" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/manga/books/:bookId", () => {
		it("単行本を削除して204を返す", async () => {
			const [book] = await db
				.insert(mangaBooks)
				.values({ name: "削除対象" })
				.returning();
			const res = await request(app).delete(`/api/manga/books/${book.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/manga/books/99999");
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).delete("/api/manga/books/abc");
			expect(res.status).toBe(400);
		});
	});
});
