import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { mangaAuthors } from "../../../db/schema/manga.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createMangaAuthor,
	deleteMangaAuthor,
	getAllMangaAuthors,
} from "./mangaAuthor.controller.js";

const app = express();
app.use(express.json());

app.get("/api/manga/authors", asyncHandler(getAllMangaAuthors));
app.post("/api/manga/authors", asyncHandler(createMangaAuthor));
app.delete("/api/manga/authors/:authorId", asyncHandler(deleteMangaAuthor));
app.use(errorHandler);

describe("manga.mangaAuthor.controller", () => {
	beforeEach(async () => {
		await db.delete(mangaAuthors);
	});

	describe("GET /api/manga/authors", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/manga/authors");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("作者一覧を名前順で返す", async () => {
			await db
				.insert(mangaAuthors)
				.values([{ name: "作者B" }, { name: "作者A" }]);
			const res = await request(app).get("/api/manga/authors");
			expect(res.status).toBe(200);
			expect(res.body).toHaveLength(2);
			// 名前のASCIIプレフィックス部分でソートされていることを確認
			const names: string[] = res.body.map((a: { name: string }) => a.name);
			expect(names).toEqual([...names].sort());
		});
	});

	describe("POST /api/manga/authors", () => {
		it("作者を新規作成して201を返す", async () => {
			const res = await request(app)
				.post("/api/manga/authors")
				.send({ name: "新規作者" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("新規作者");
			expect(res.body.id).toBeDefined();
		});

		it("nameが空で400を返す", async () => {
			const res = await request(app)
				.post("/api/manga/authors")
				.send({ name: "" });
			expect(res.status).toBe(400);
		});

		it("nameが未指定で400を返す", async () => {
			const res = await request(app).post("/api/manga/authors").send({});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/manga/authors/:authorId", () => {
		it("作者を削除して204を返す", async () => {
			const [author] = await db
				.insert(mangaAuthors)
				.values({ name: "削除対象" })
				.returning();
			const res = await request(app).delete(`/api/manga/authors/${author.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/manga/authors/99999");
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).delete("/api/manga/authors/abc");
			expect(res.status).toBe(400);
		});
	});
});
