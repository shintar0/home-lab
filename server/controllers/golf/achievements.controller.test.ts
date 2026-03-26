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
import type { GolfAchievements } from "../../../types/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import { getGolfAchievements } from "./achievements.controller.js";

const app = express();
app.use(express.json());
app.get("/api/golf/achievements", asyncHandler(getGolfAchievements));
app.use(errorHandler);

describe("golf.achievements.controller", () => {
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
					par: 4,
				})),
			)
			.returning();
		testHoleIds = holeRows.map((h) => h.id);
	});

	it("カテゴリが初期状態で返る", async () => {
		const res = await request(app).get("/api/golf/achievements");
		expect(res.status).toBe(200);
		const payload = res.body as GolfAchievements;
		for (const category of payload.categories) {
			expect(category.items.every((item) => item.achieved_at === null)).toBe(
				true,
			);
		}
	});

	it("ラウンドがあるとスコアとホールの実績が埋まる", async () => {
		const [round] = await db
			.insert(rounds)
			.values([{ played_at: new Date("2025-02-01") }])
			.returning();
		await db.insert(roundCourses).values({
			round_id: round.id,
			course_id: testCourseId,
			order: 1,
		});
		await db.insert(scores).values(
			testHoleIds.map((holeId, index) => ({
				round_id: round.id,
				hole_id: holeId,
				strokes: index === 0 ? 4 : 5,
				putters: 2,
			})),
		);

		const res = await request(app).get("/api/golf/achievements");
		expect(res.status).toBe(200);
		const payload = res.body as GolfAchievements;
		const scoreCategory = payload.categories.find((c) => c.id === "score-18");
		if (!scoreCategory) {
			throw new Error("score category missing");
		}
		const scoreItem = scoreCategory.items.find(
			(item) => item.id === "score-72",
		);
		if (!scoreItem) {
			throw new Error("72切りの実績がありません");
		}
		expect(scoreItem.round_id).toBe(round.id);
		expect(scoreItem.achieved_at).toBe(round.played_at.toISOString());
		expect(scoreItem.course_names).toContain("A");

		const holeCategory = payload.categories.find((c) => c.id === "hole");
		if (!holeCategory) {
			throw new Error("ホールカテゴリが見つかりません");
		}
		const parItem = holeCategory.items.find((item) => item.id === "hole-par");
		if (!parItem) {
			throw new Error("初のパー実績がありません");
		}
		expect(parItem.achieved_at).toBe(round.played_at.toISOString());
		expect(parItem.detail).toContain("ホール1");
	});
});
