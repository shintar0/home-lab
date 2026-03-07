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
	let testClubId: number;
	let testCourseId1: number;
	let testCourseId2: number;

	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// テスト用のゴルフ場とコースを作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Test Club" }])
			.returning();
		testClubId = clubRows[0].id;

		const courseRows = await db
			.insert(courses)
			.values([
				{ club_id: testClubId, name: "Course 1" },
				{ club_id: testClubId, name: "Course 2" },
			])
			.returning();
		testCourseId1 = courseRows[0].id;
		testCourseId2 = courseRows[1].id;
	});

	describe("GET /api/golf/rounds", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/rounds");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("ラウンド一覧を返す（コース情報含む）", async () => {
			const playedAt = new Date().toISOString();
			// サービス経由で作成
			await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: playedAt,
					course_ids: [testCourseId1],
				});
			await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: playedAt,
					course_ids: [testCourseId1, testCourseId2],
				});
			const res = await request(app).get("/api/golf/rounds");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body[0].course_ids).toBeDefined();
			expect(res.body[1].course_ids).toBeDefined();
		});

		it("スコア未入力の場合 total_score/total_putters が null", async () => {
			await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: new Date().toISOString(),
					course_ids: [testCourseId1],
				});
			const res = await request(app).get("/api/golf/rounds");
			expect(res.status).toBe(200);
			expect(res.body[0].total_score).toBeNull();
			expect(res.body[0].total_putters).toBeNull();
		});

		it("スコア入力済みの場合 total_score/total_putters が合計値", async () => {
			// ラウンドとホールを作成
			const createRes = await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: new Date().toISOString(),
					course_ids: [testCourseId1],
				});
			const roundId: number = createRes.body.id;

			const holeRows = await db
				.insert(holes)
				.values([
					{ course_id: testCourseId1, hole_number: 1, par: 4 },
					{ course_id: testCourseId1, hole_number: 2, par: 3 },
				])
				.returning();
			await db.insert(scores).values([
				{ round_id: roundId, hole_id: holeRows[0].id, strokes: 5, putters: 2 },
				{ round_id: roundId, hole_id: holeRows[1].id, strokes: 4, putters: 3 },
			]);

			const res = await request(app).get("/api/golf/rounds");
			expect(res.status).toBe(200);
			const target = (
				res.body as { id: number; total_score: number; total_putters: number }[]
			).find((r) => r.id === roundId);
			expect(target?.total_score).toBe(9);
			expect(target?.total_putters).toBe(5);
		});

		it("プレー日の降順で並んでいる", async () => {
			await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					course_ids: [testCourseId1],
				});
			await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: "2025-03-01T09:00:00.000Z",
					course_ids: [testCourseId1],
				});
			await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: "2025-02-01T09:00:00.000Z",
					course_ids: [testCourseId1],
				});
			const res = await request(app).get("/api/golf/rounds");
			expect(res.status).toBe(200);
			const dates = (res.body as { played_at: string }[]).map((r) =>
				new Date(r.played_at).getTime(),
			);
			expect(dates[0]).toBeGreaterThan(dates[1]);
			expect(dates[1]).toBeGreaterThan(dates[2]);
		});
	});

	describe("GET /api/golf/rounds/:id", () => {
		it("指定IDのラウンドを返す（コース情報含む）", async () => {
			const playedAt = new Date().toISOString();
			const createRes = await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: playedAt,
					course_ids: [testCourseId1, testCourseId2],
				});
			const res = await request(app).get(
				`/api/golf/rounds/${createRes.body.id}`,
			);
			expect(res.status).toBe(200);
			expect(res.body.id).toBe(createRes.body.id);
			expect(res.body.courses).toHaveLength(2);
			expect((res.body.courses as { id: number }[]).map((c) => c.id)).toEqual([
				testCourseId1,
				testCourseId2,
			]);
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
		it("新規作成できる（1コース）", async () => {
			const playedAt = "2025-01-01T09:00:00.000Z";
			const res = await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: playedAt,
					course_ids: [testCourseId1],
				});
			expect(res.status).toBe(201);
			expect(res.body.played_at).toBe(playedAt);
			expect(res.body.course_ids).toEqual([testCourseId1]);
		});

		it("新規作成できる（2コース）", async () => {
			const playedAt = "2025-01-01T09:00:00.000Z";
			const res = await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: playedAt,
					course_ids: [testCourseId1, testCourseId2],
				});
			expect(res.status).toBe(201);
			expect(res.body.course_ids).toEqual([testCourseId1, testCourseId2]);
		});

		it("不正なデータ（course_ids無し） → 400", async () => {
			const res = await request(app).post("/api/golf/rounds").send({
				played_at: "2025-01-01T09:00:00.000Z",
			});
			expect(res.status).toBe(400);
		});

		it("不正なデータ（空のcourse_ids） → 400", async () => {
			const res = await request(app).post("/api/golf/rounds").send({
				played_at: "2025-01-01T09:00:00.000Z",
				course_ids: [],
			});
			expect(res.status).toBe(400);
		});

		it("不正なデータ（3つ以上のcourse_ids） → 400", async () => {
			const res = await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					course_ids: [1, 2, 3],
				});
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/rounds/:id", () => {
		it("更新できる", async () => {
			const createRes = await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: new Date().toISOString(),
					course_ids: [testCourseId1],
				});
			const newPlayedAt = "2025-02-01T10:00:00.000Z";
			const res = await request(app)
				.put(`/api/golf/rounds/${createRes.body.id}`)
				.send({ played_at: newPlayedAt, course_ids: [testCourseId2] });
			expect(res.status).toBe(200);
			expect(res.body.played_at).toBe(newPlayedAt);
			expect(res.body.course_ids).toEqual([testCourseId2]);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/rounds/999")
				.send({
					played_at: new Date().toISOString(),
					course_ids: [testCourseId1],
				});
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/rounds/abc")
				.send({
					played_at: new Date().toISOString(),
					course_ids: [testCourseId1],
				});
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
		it("削除できる（関連roundCoursesも削除）", async () => {
			const createRes = await request(app)
				.post("/api/golf/rounds")
				.send({
					played_at: new Date().toISOString(),
					course_ids: [testCourseId1, testCourseId2],
				});
			const res = await request(app).delete(
				`/api/golf/rounds/${createRes.body.id}`,
			);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(rounds)
				.where(sql`${rounds.id} = ${createRes.body.id}`);
			expect(check.length).toBe(0);

			// roundCoursesも削除されていることを確認
			const rcCheck = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${createRes.body.id}`);
			expect(rcCheck.length).toBe(0);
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
