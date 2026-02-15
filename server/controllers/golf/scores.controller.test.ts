import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createScore,
	deleteScore,
	getAllScores,
	getScoreById,
	updateScore,
} from "./scores.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/scores", asyncHandler(getAllScores));
app.get("/api/golf/scores/:id", asyncHandler(getScoreById));
app.post("/api/golf/scores", asyncHandler(createScore));
app.put("/api/golf/scores/:id", asyncHandler(updateScore));
app.delete("/api/golf/scores/:id", asyncHandler(deleteScore));
app.use(errorHandler);

describe("golf.scores.controller", () => {
	let testClubId: number;
	let testCourseId: number;
	let testHoleId: number;
	let testRoundId: number;

	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// テスト用のゴルフ場を作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Test Club" }])
			.returning();
		testClubId = clubRows[0].id;

		const courseRows = await db
			.insert(courses)
			.values([{ club_id: testClubId, name: "Test Course" }])
			.returning();
		testCourseId = courseRows[0].id;

		const holeRows = await db
			.insert(holes)
			.values([{ course_id: testCourseId, hole_number: 1, par: 4 }])
			.returning();
		testHoleId = holeRows[0].id;

		const roundRows = await db
			.insert(rounds)
			.values([{ played_at: new Date() }])
			.returning();
		testRoundId = roundRows[0].id;
	});

	describe("GET /api/golf/scores", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/scores");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("スコア一覧を返す", async () => {
			await db.insert(scores).values([
				{ round_id: testRoundId, hole_id: testHoleId, strokes: 4, putters: 2 },
				{ round_id: testRoundId, hole_id: testHoleId, strokes: 5, putters: 2 },
			]);
			const res = await request(app).get("/api/golf/scores");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/golf/scores/:id", () => {
		it("指定IDのスコアを返す", async () => {
			const rows = await db
				.insert(scores)
				.values({
					round_id: testRoundId,
					hole_id: testHoleId,
					strokes: 4,
					putters: 2,
				})
				.returning();
			const res = await request(app).get(`/api/golf/scores/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.strokes).toBe(4);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/golf/scores/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/scores/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/scores", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/golf/scores").send({
				round_id: testRoundId,
				hole_id: testHoleId,
				strokes: 5,
				putters: 2,
			});
			expect(res.status).toBe(201);
			expect(res.body.strokes).toBe(5);
			expect(res.body.putters).toBe(2);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/scores")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/scores/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(scores)
				.values({
					round_id: testRoundId,
					hole_id: testHoleId,
					strokes: 4,
					putters: 2,
				})
				.returning();
			const res = await request(app)
				.put(`/api/golf/scores/${rows[0].id}`)
				.send({
					round_id: testRoundId,
					hole_id: testHoleId,
					strokes: 3,
					putters: 1,
				});
			expect(res.status).toBe(200);
			expect(res.body.strokes).toBe(3);
			expect(res.body.putters).toBe(1);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/golf/scores/999").send({
				round_id: testRoundId,
				hole_id: testHoleId,
				strokes: 4,
				putters: 2,
			});
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/golf/scores/abc").send({
				round_id: testRoundId,
				hole_id: testHoleId,
				strokes: 4,
				putters: 2,
			});
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/golf/scores/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/scores/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(scores)
				.values({
					round_id: testRoundId,
					hole_id: testHoleId,
					strokes: 4,
					putters: 2,
				})
				.returning();
			const res = await request(app).delete(`/api/golf/scores/${rows[0].id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(scores)
				.where(sql`${scores.id} = ${rows[0].id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/scores/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/scores/abc");
			expect(res.status).toBe(400);
		});
	});
});
