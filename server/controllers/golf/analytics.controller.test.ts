import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	clubs,
	companions,
	courses,
	holes,
	roundCompanions,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import { getGolfAnalytics } from "./analytics.controller.js";

const app = express();
app.use(express.json());
app.get("/api/golf/analytics", asyncHandler(getGolfAnalytics));
app.use(errorHandler);

describe("golf.analytics.controller", () => {
	let testClubId: number;
	let testCourseId: number;
	/** par4 × 9ホール */
	let testHoleIds: number[];

	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(roundCompanions);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);
		await db.delete(companions);

		const [club] = await db
			.insert(clubs)
			.values([{ name: "Test Club" }])
			.returning();
		testClubId = club.id;

		const [course] = await db
			.insert(courses)
			.values([{ club_id: testClubId, name: "A", hole_count: 9 }])
			.returning();
		testCourseId = course.id;

		const holeRows = await db
			.insert(holes)
			.values(
				Array.from({ length: 9 }, (_, i) => ({
					course_id: testCourseId,
					hole_number: i + 1,
					par: 4, // par4 のみ
				})),
			)
			.returning();
		testHoleIds = holeRows.map((h) => h.id);
	});

	/** 9ホール分スコアを一括挿入するヘルパー */
	const insertScores = async (
		roundId: number,
		perHole: {
			strokes: number;
			putters: number;
			ob?: number;
			bunker?: number;
			penalty?: number;
			tee_shot_direction?: string;
			tee_shot_result?: string;
		},
	) => {
		await db.insert(scores).values(
			testHoleIds.map((holeId) => ({
				round_id: roundId,
				hole_id: holeId,
				strokes: perHole.strokes,
				putters: perHole.putters,
				ob: perHole.ob,
				bunker: perHole.bunker,
				penalty: perHole.penalty,
				tee_shot_direction: perHole.tee_shot_direction,
				tee_shot_result: perHole.tee_shot_result,
			})),
		);
	};

	describe("GET /api/golf/analytics", () => {
		it("ラウンドがない場合は空の分析データを返す", async () => {
			const res = await request(app).get("/api/golf/analytics");
			expect(res.status).toBe(200);
			expect(res.body.round_count).toBe(0);
			expect(res.body.hole_count).toBe(0);
			expect(res.body.primary.avg_score).toBeNull();
			expect(res.body.detail.direction_distribution).toEqual({});
		});

		it("無効な period パラメータは 400 を返す", async () => {
			const res = await request(app).get("/api/golf/analytics?period=invalid");
			expect(res.status).toBe(400);
		});

		it("スコアがあるラウンドで主要な分析値が正しく算出される", async () => {
			// ラウンド1: 5打 2パット (par4)
			//   アプローチ打数 = 3 → par-2=2 なので parOn=false, bogeyOn=true
			const [round1] = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-01-01") }])
				.returning();
			await db
				.insert(roundCourses)
				.values({ round_id: round1.id, course_id: testCourseId, order: 1 });
			await insertScores(round1.id, { strokes: 5, putters: 2 });

			const res = await request(app).get("/api/golf/analytics");
			expect(res.status).toBe(200);
			expect(res.body.round_count).toBe(1);
			expect(res.body.hole_count).toBe(9);
			expect(res.body.primary.avg_score).toBe(45); // 5打 × 9H
			expect(res.body.primary.avg_putts).toBe(18); // 2パット × 9H
			// par4 で strokes-putters=3 > par-2=2 なのでparOn=0%
			expect(res.body.primary.par_on_rate).toBe(0);
			// strokes-putters=3 <= par-1=3 なのでbogeyOn=100%
			expect(res.body.primary.bogey_on_rate).toBe(100);
			// putters=2 <= 2 なので 1-2パット率100%
			expect(res.body.primary.one_two_putt_rate).toBe(100);
		});

		it("任意入力の詳細分析が正しく算出される", async () => {
			const [round1] = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-06-01") }])
				.returning();
			await db
				.insert(roundCourses)
				.values({ round_id: round1.id, course_id: testCourseId, order: 1 });
			// 9H全て FW + ストレート + OB1 + バンカー2 + ペナルティ0
			await insertScores(round1.id, {
				strokes: 4,
				putters: 2,
				ob: 1,
				bunker: 2,
				penalty: 0,
				tee_shot_direction: "FW",
				tee_shot_result: "ストレート",
			});

			const res = await request(app).get("/api/golf/analytics");
			expect(res.status).toBe(200);
			expect(res.body.detail.avg_ob).toBe(9); // 1 × 9H
			expect(res.body.detail.avg_bunker).toBe(18); // 2 × 9H
			expect(res.body.detail.avg_penalty).toBe(0);
			expect(res.body.detail.fairway_hit_rate).toBe(100); // 全H FW
			expect(res.body.detail.fairway_data_count).toBe(9);
			expect(res.body.detail.clean_hit_rate).toBe(100); // 全H ストレート
			expect(res.body.detail.result_distribution["ストレート"]).toBe(9);
			expect(res.body.detail.direction_distribution["FW"]).toBe(9);
		});

		it("last_5_rounds で直近5ラウンドのみ集計される", async () => {
			// 7ラウンド作成
			for (let i = 0; i < 7; i++) {
				const [round] = await db
					.insert(rounds)
					.values([
						{
							played_at: new Date(`2025-0${i + 1}-01`),
						},
					])
					.returning();
				await db
					.insert(roundCourses)
					.values({ round_id: round.id, course_id: testCourseId, order: 1 });
				await insertScores(round.id, { strokes: 4 + i, putters: 2 });
			}

			const res = await request(app).get(
				"/api/golf/analytics?period=last_5_rounds",
			);
			expect(res.status).toBe(200);
			expect(res.body.round_count).toBe(5);
		});

		it("par3 ワンオン率が正しく算出される", async () => {
			// par3 ホールでデータを作成するためにホールを上書き
			await db.delete(scores);
			await db.delete(holes);
			const par3Holes = await db
				.insert(holes)
				.values([
					{ course_id: testCourseId, hole_number: 1, par: 3 },
					{ course_id: testCourseId, hole_number: 2, par: 3 },
					{ course_id: testCourseId, hole_number: 3, par: 4 },
				])
				.returning();

			const [round1] = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-12-01") }])
				.returning();
			await db
				.insert(roundCourses)
				.values({ round_id: round1.id, course_id: testCourseId, order: 1 });

			// ホール1: par3 ワンオン, ホール2: par3 左, ホール3: par4 FW
			await db.insert(scores).values([
				{
					round_id: round1.id,
					hole_id: par3Holes[0].id,
					strokes: 3,
					putters: 2,
					tee_shot_direction: "ワンオン",
				},
				{
					round_id: round1.id,
					hole_id: par3Holes[1].id,
					strokes: 4,
					putters: 2,
					tee_shot_direction: "左",
				},
				{
					round_id: round1.id,
					hole_id: par3Holes[2].id,
					strokes: 4,
					putters: 2,
					tee_shot_direction: "FW",
				},
			]);

			const res = await request(app).get("/api/golf/analytics");
			expect(res.status).toBe(200);
			// par3 は hole1,2 の2件 → ワンオンは1件 → 50%
			expect(res.body.detail.par3_on_rate).toBe(50);
			expect(res.body.detail.par3_data_count).toBe(2);
			// FW対象は par4 の hole3 のみ → 100%
			expect(res.body.detail.fairway_hit_rate).toBe(100);
		});
	});
});
