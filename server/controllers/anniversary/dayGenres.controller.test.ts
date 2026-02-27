import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { dayGenres, days, genres } from "../../../db/schema/anniversary.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createDayGenre,
	deleteDayGenre,
	getDayGenresByDayId,
} from "./dayGenres.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get(
	"/api/anniversary/days/:dayId/genres",
	asyncHandler(getDayGenresByDayId),
);
app.post("/api/anniversary/day-genres", asyncHandler(createDayGenre));
app.delete("/api/anniversary/day-genres/:id", asyncHandler(deleteDayGenre));
app.use(errorHandler);

describe("anniversary.dayGenres.controller", () => {
	let testDayId: number;
	let testGenreId: number;

	beforeEach(async () => {
		await db.delete(dayGenres);
		await db.delete(days);
		await db.delete(genres);

		const dayRows = await db
			.insert(days)
			.values({ date: "2020-03-15", name: "テスト記念日" })
			.returning();
		testDayId = dayRows[0].id;

		const genreRows = await db
			.insert(genres)
			.values({ name: "テストジャンル" })
			.returning();
		testGenreId = genreRows[0].id;
	});

	describe("GET /api/anniversary/days/:dayId/genres", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get(
				`/api/anniversary/days/${testDayId}/genres`,
			);
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("紐付け一覧を返す", async () => {
			await db.insert(dayGenres).values({
				day_id: testDayId,
				genre_id: testGenreId,
			});
			const res = await request(app).get(
				`/api/anniversary/days/${testDayId}/genres`,
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].day_id).toBe(testDayId);
			expect(res.body[0].genre_id).toBe(testGenreId);
		});

		it("不正なdayId → 400", async () => {
			const res = await request(app).get("/api/anniversary/days/abc/genres");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/anniversary/day-genres", () => {
		it("新規紐付けを作成できる", async () => {
			const res = await request(app)
				.post("/api/anniversary/day-genres")
				.send({ day_id: testDayId, genre_id: testGenreId });
			expect(res.status).toBe(201);
			expect(res.body.day_id).toBe(testDayId);
			expect(res.body.genre_id).toBe(testGenreId);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/anniversary/day-genres")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/anniversary/day-genres/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(dayGenres)
				.values({ day_id: testDayId, genre_id: testGenreId })
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(
				`/api/anniversary/day-genres/${id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/anniversary/day-genres/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/anniversary/day-genres/abc");
			expect(res.status).toBe(400);
		});
	});
});
