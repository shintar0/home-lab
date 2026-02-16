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
	updateRound,
} from "./round-bulk.controller.js";

const app = express();
app.use(express.json());

app.post("/api/golf/rounds/bulk", asyncHandler(createRound));
app.put("/api/golf/rounds/bulk/:id", asyncHandler(updateRound));
app.delete("/api/golf/rounds/bulk/:id", asyncHandler(deleteRound));
app.use(errorHandler);

describe("golf.round-bulk.controller", () => {
	let existingClubId: number;
	let existingCourseId: number;
	let existingHoleIds: number[];

	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// 既存のテストデータを作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Existing Club" }])
			.returning();
		existingClubId = clubRows[0].id;

		const courseRows = await db
			.insert(courses)
			.values([
				{ club_id: existingClubId, name: "Existing Course", hole_count: 9 },
			])
			.returning();
		existingCourseId = courseRows[0].id;

		// 9ホール作成
		const holeValues = Array.from({ length: 9 }, (_, i) => ({
			course_id: existingCourseId,
			hole_number: i + 1,
			par: 4,
		}));
		const holeRows = await db.insert(holes).values(holeValues).returning();
		existingHoleIds = holeRows.map((h) => h.id);
	});

	describe("POST /api/golf/rounds/bulk", () => {
		it("既存のゴルフ場・コースでラウンドを作成できる", async () => {
			const res = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
				});

			expect(res.status).toBe(201);
			expect(res.body.round_id).toBeDefined();
			expect(res.body.club_id).toBe(existingClubId);
			expect(res.body.course_ids).toEqual([existingCourseId]);
		});

		it("新規ゴルフ場・コースでラウンドを作成できる", async () => {
			const res = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					club: {
						type: "new",
						name: "New Club",
						address: "Test Address",
					},
					courses: [
						{
							type: "new",
							name: "New Course",
							hole_count: 9,
							holes: Array.from({ length: 9 }, (_, i) => ({
								hole_number: i + 1,
								par: 4,
							})),
						},
					],
				});

			expect(res.status).toBe(201);
			expect(res.body.round_id).toBeDefined();
			expect(res.body.club_id).not.toBe(existingClubId);
		});

		it("スコア付きでラウンドを作成できる", async () => {
			const res = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
					scores: existingHoleIds.map((holeId) => ({
						hole_id: holeId,
						strokes: 5,
						putters: 2,
					})),
				});

			expect(res.status).toBe(201);
			expect(res.body.score_ids.length).toBe(9);
		});

		it("不正なリクエストボディ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});

		it("存在しないclub_id → 404", async () => {
			const res = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					club: { type: "existing", club_id: 99999 },
					courses: [{ type: "existing", course_id: existingCourseId }],
				});

			expect(res.status).toBe(404);
		});

		it("存在しないcourse_id → 404", async () => {
			const res = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: 99999 }],
				});

			expect(res.status).toBe(404);
		});
	});

	describe("PUT /api/golf/rounds/bulk/:id", () => {
		it("ラウンドを別コース・スコア付きで更新できる", async () => {
			const createRes = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
				});

			const courseRows = await db
				.insert(courses)
				.values([
					{ club_id: existingClubId, name: "Existing Course 2", hole_count: 9 },
				])
				.returning();
			const secondCourseId = courseRows[0].id;
			const holeRows = await db
				.insert(holes)
				.values(
					Array.from({ length: 9 }, (_, i) => ({
						course_id: secondCourseId,
						hole_number: i + 1,
						par: 4,
					})),
				)
				.returning();

			const res = await request(app)
				.put(`/api/golf/rounds/bulk/${createRes.body.round_id}`)
				.send({
					played_at: "2025-02-01T09:00:00.000Z",
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: secondCourseId }],
					scores: holeRows.map((hole) => ({
						hole_id: hole.id,
						strokes: 5,
						putters: 2,
					})),
				});

			expect(res.status).toBe(200);
			expect(res.body.course_ids).toEqual([secondCourseId]);

			const scoreCount = await db
				.select()
				.from(scores)
				.where(sql`${scores.round_id} = ${createRes.body.round_id}`);
			expect(scoreCount.length).toBe(9);
		});

		it("不正なリクエストボディ → 400", async () => {
			const res = await request(app)
				.put("/api/golf/rounds/bulk/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});

		it("存在しないラウンドID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/rounds/bulk/99999")
				.send({
					played_at: "2025-02-01T09:00:00.000Z",
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
				});

			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/golf/rounds/bulk/:id", () => {
		it("ラウンドを削除できる", async () => {
			const createRes = await request(app)
				.post("/api/golf/rounds/bulk")
				.send({
					played_at: "2025-01-01T09:00:00.000Z",
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
					scores: existingHoleIds.map((holeId) => ({
						hole_id: holeId,
						strokes: 5,
						putters: 2,
					})),
				});

			const res = await request(app)
				.delete(`/api/golf/rounds/bulk/${createRes.body.round_id}`)
				.send();

			expect(res.status).toBe(204);

			const remainingRound = await db
				.select()
				.from(rounds)
				.where(sql`${rounds.id} = ${createRes.body.round_id}`);
			expect(remainingRound.length).toBe(0);
		});

		it("存在しないラウンドID → 404", async () => {
			const res = await request(app)
				.delete("/api/golf/rounds/bulk/99999")
				.send();

			expect(res.status).toBe(404);
		});
	});
});
