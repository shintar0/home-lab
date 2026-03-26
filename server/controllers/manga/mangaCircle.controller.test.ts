import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { mangaCircles } from "../../../db/schema/manga.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createMangaCircle,
	deleteMangaCircle,
	getAllMangaCircles,
} from "./mangaCircle.controller.js";

const app = express();
app.use(express.json());

app.get("/api/manga/circles", asyncHandler(getAllMangaCircles));
app.post("/api/manga/circles", asyncHandler(createMangaCircle));
app.delete("/api/manga/circles/:circleId", asyncHandler(deleteMangaCircle));
app.use(errorHandler);

describe("manga.mangaCircle.controller", () => {
	beforeEach(async () => {
		await db.delete(mangaCircles);
	});

	describe("GET /api/manga/circles", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/manga/circles");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("サークル一覧を名前順で返す", async () => {
			await db
				.insert(mangaCircles)
				.values([{ name: "サークルB" }, { name: "サークルA" }]);
			const res = await request(app).get("/api/manga/circles");
			expect(res.status).toBe(200);
			expect(res.body).toHaveLength(2);
			// 名前のASCIIプレフィックス部分でソートされていることを確認
			const names: string[] = res.body.map((c: { name: string }) => c.name);
			expect(names).toEqual([...names].sort());
		});
	});

	describe("POST /api/manga/circles", () => {
		it("サークルを新規作成して201を返す", async () => {
			const res = await request(app)
				.post("/api/manga/circles")
				.send({ name: "新規サークル" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("新規サークル");
			expect(res.body.id).toBeDefined();
		});

		it("nameが空で400を返す", async () => {
			const res = await request(app)
				.post("/api/manga/circles")
				.send({ name: "" });
			expect(res.status).toBe(400);
		});

		it("nameが未指定で400を返す", async () => {
			const res = await request(app).post("/api/manga/circles").send({});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/manga/circles/:circleId", () => {
		it("サークルを削除して204を返す", async () => {
			const [circle] = await db
				.insert(mangaCircles)
				.values({ name: "削除対象" })
				.returning();
			const res = await request(app).delete(`/api/manga/circles/${circle.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/manga/circles/99999");
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).delete("/api/manga/circles/abc");
			expect(res.status).toBe(400);
		});
	});
});
