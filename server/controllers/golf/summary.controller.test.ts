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
import { getSummary } from "./summary.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/summary", asyncHandler(getSummary));
app.use(errorHandler);

describe("golf.summary.controller", () => {
	let testClubId: number;
	let testCourseId: number;
	let testHoleIds: number[];

	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// テスト用データを作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Test Club" }])
			.returning();
		testClubId = clubRows[0].id;

		const courseRows = await db
			.insert(courses)
			.values([{ club_id: testClubId, name: "Test Course", hole_count: 9 }])
			.returning();
		testCourseId = courseRows[0].id;

		// 9ホール作成
		const holeValues = Array.from({ length: 9 }, (_, i) => ({
			course_id: testCourseId,
			hole_number: i + 1,
			par: 4,
		}));
		const holeRows = await db.insert(holes).values(holeValues).returning();
		testHoleIds = holeRows.map((h) => h.id);
	});

	describe("GET /api/golf/summary", () => {
		it("ラウンドがない場合、nullを含むサマリーを返す", async () => {
			const res = await request(app).get("/api/golf/summary");
			expect(res.status).toBe(200);
			expect(res.body.best).toBeNull();
			expect(res.body.average_strokes).toBeNull();
			expect(res.body.round_count).toBe(0);
		});

		it("スコアがあるラウンドがある場合、正しいサマリーを返す", async () => {
			// ラウンド作成
			const roundRows = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-01-01T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: roundRows[0].id,
				course_id: testCourseId,
				order: 1,
			});

			// スコア登録
			const scoreValues = testHoleIds.map((holeId) => ({
				round_id: roundRows[0].id,
				hole_id: holeId,
				strokes: 5,
				putters: 2,
			}));
			await db.insert(scores).values(scoreValues);

			const res = await request(app).get("/api/golf/summary");
			expect(res.status).toBe(200);
			expect(res.body.best).not.toBeNull();
			expect(res.body.best.total_strokes).toBe(45);
			expect(res.body.best.total_putters).toBe(18);
			expect(res.body.round_count).toBe(1);
		});

		it("クエリパラメータで期間絞り込みができる", async () => {
			// ラウンド1（2025年1月）
			const round1 = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-01-15T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: round1[0].id,
				course_id: testCourseId,
				order: 1,
			});
			const scores1 = testHoleIds.map((holeId) => ({
				round_id: round1[0].id,
				hole_id: holeId,
				strokes: 4,
				putters: 2,
			}));
			await db.insert(scores).values(scores1);

			// ラウンド2（2025年3月）
			const round2 = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-03-15T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: round2[0].id,
				course_id: testCourseId,
				order: 1,
			});
			const scores2 = testHoleIds.map((holeId) => ({
				round_id: round2[0].id,
				hole_id: holeId,
				strokes: 6,
				putters: 3,
			}));
			await db.insert(scores).values(scores2);

			// 2月で絞り込み → 該当なし
			const res1 = await request(app).get(
				"/api/golf/summary?start_date=2025-02-01&end_date=2025-02-28",
			);
			expect(res1.status).toBe(200);
			expect(res1.body.round_count).toBe(0);

			// 1月で絞り込み → ラウンド1のみ
			const res2 = await request(app).get(
				"/api/golf/summary?start_date=2025-01-01&end_date=2025-01-31",
			);
			expect(res2.status).toBe(200);
			expect(res2.body.round_count).toBe(1);
			expect(res2.body.best.total_strokes).toBe(36);
		});
	});
});
