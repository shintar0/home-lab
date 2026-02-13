import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { courses, holes, rounds, scores } from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createRound,
	deleteRound,
	getAllRounds,
	getRoundById,
	updateRound,
} from "./rounds.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/rounds", asyncHandler(getAllRounds));
app.get("/api/golf/rounds/:id", asyncHandler(getRoundById));
app.post("/api/golf/rounds", asyncHandler(createRound));
app.put("/api/golf/rounds/:id", asyncHandler(updateRound));
app.delete("/api/golf/rounds/:id", asyncHandler(deleteRound));
app.use(errorHandler);

describe("golf.rounds.controller", () => {
	let testCourseId: number;

	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);

		const courseRows = await db
			.insert(courses)
			.values([{ name: "Test Course" }])
			.returning();
		testCourseId = courseRows[0].id;
	});

	describe("GET /api/golf/rounds", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/rounds");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("ラウンド一覧を返す", async () => {
			const playedAt = new Date().toISOString();
			await db.insert(rounds).values([
				{ course_id: testCourseId, played_at: new Date(playedAt) },
				{ course_id: testCourseId, played_at: new Date(playedAt) },
			]);
			const res = await request(app).get("/api/golf/rounds");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/golf/rounds/:id", () => {
		it("指定IDのラウンドを返す", async () => {
			const rows = await db
				.insert(rounds)
				.values({ course_id: testCourseId, played_at: new Date() })
				.returning();
			const res = await request(app).get(`/api/golf/rounds/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.course_id).toBe(testCourseId);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/golf/rounds/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/rounds/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/rounds", () => {
		it("新規作成できる", async () => {
			const playedAt = "2025-01-01T09:00:00.000Z";
			const res = await request(app).post("/api/golf/rounds").send({
				course_id: testCourseId,
				played_at: playedAt,
			});
			expect(res.status).toBe(201);
			expect(res.body.course_id).toBe(testCourseId);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/rounds")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/rounds/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(rounds)
				.values({ course_id: testCourseId, played_at: new Date() })
				.returning();
			const newPlayedAt = "2025-02-01T10:00:00.000Z";
			const res = await request(app)
				.put(`/api/golf/rounds/${rows[0].id}`)
				.send({ course_id: testCourseId, played_at: newPlayedAt });
			expect(res.status).toBe(200);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/rounds/999")
				.send({ course_id: testCourseId, played_at: new Date().toISOString() });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/rounds/abc")
				.send({ course_id: testCourseId, played_at: new Date().toISOString() });
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/golf/rounds/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/rounds/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(rounds)
				.values({ course_id: testCourseId, played_at: new Date() })
				.returning();
			const res = await request(app).delete(`/api/golf/rounds/${rows[0].id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(rounds)
				.where(sql`${rounds.id} = ${rows[0].id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/rounds/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/rounds/abc");
			expect(res.status).toBe(400);
		});
	});
});
