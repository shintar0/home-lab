import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { dayGenres, genres } from "../../../db/schema/anniversary.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createAnniversaryGenre,
	deleteAnniversaryGenre,
	getAllAnniversaryGenres,
	getAnniversaryGenreById,
	updateAnniversaryGenre,
} from "./genres.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/anniversary/genres", asyncHandler(getAllAnniversaryGenres));
app.get("/api/anniversary/genres/:id", asyncHandler(getAnniversaryGenreById));
app.post("/api/anniversary/genres", asyncHandler(createAnniversaryGenre));
app.put("/api/anniversary/genres/:id", asyncHandler(updateAnniversaryGenre));
app.delete("/api/anniversary/genres/:id", asyncHandler(deleteAnniversaryGenre));
app.use(errorHandler);

describe("anniversary.genres.controller", () => {
	beforeEach(async () => {
		await db.delete(dayGenres);
		await db.delete(genres);
	});

	describe("GET /api/anniversary/genres", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/anniversary/genres");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("ジャンル一覧を返す", async () => {
			await db.insert(genres).values([{ name: "旅行" }, { name: "食事" }]);
			const res = await request(app).get("/api/anniversary/genres");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/anniversary/genres/:id", () => {
		it("指定IDのジャンルを返す", async () => {
			const rows = await db.insert(genres).values({ name: "旅行" }).returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/anniversary/genres/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("旅行");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/anniversary/genres/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/anniversary/genres/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/anniversary/genres", () => {
		it("新規作成できる", async () => {
			const res = await request(app)
				.post("/api/anniversary/genres")
				.send({ name: "旅行" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("旅行");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/anniversary/genres")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/anniversary/genres/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(genres)
				.values({ name: "旧ジャンル" })
				.returning();
			const id = rows[0].id;

			const res = await request(app)
				.put(`/api/anniversary/genres/${id}`)
				.send({ name: "新ジャンル" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("新ジャンル");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/anniversary/genres/999")
				.send({ name: "更新テスト" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/anniversary/genres/abc")
				.send({ name: "更新テスト" });
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/anniversary/genres/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/anniversary/genres/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(genres)
				.values({ name: "削除予定" })
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/anniversary/genres/${id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/anniversary/genres/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/anniversary/genres/abc");
			expect(res.status).toBe(400);
		});
	});
});
