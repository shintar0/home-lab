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
	createHole,
	deleteHole,
	getAllHoles,
	getHoleById,
	updateHole,
} from "./holes.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/holes", asyncHandler(getAllHoles));
app.get("/api/golf/holes/:id", asyncHandler(getHoleById));
app.post("/api/golf/holes", asyncHandler(createHole));
app.put("/api/golf/holes/:id", asyncHandler(updateHole));
app.delete("/api/golf/holes/:id", asyncHandler(deleteHole));
app.use(errorHandler);

describe("golf.holes.controller", () => {
	let testClubId: number;
	let testCourseId: number;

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
	});

	describe("GET /api/golf/holes", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/holes");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("ホール一覧を返す", async () => {
			await db.insert(holes).values([
				{ course_id: testCourseId, hole_number: 1, par: 4 },
				{ course_id: testCourseId, hole_number: 2, par: 3 },
			]);
			const res = await request(app).get("/api/golf/holes");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/golf/holes/:id", () => {
		it("指定IDのホールを返す", async () => {
			const rows = await db
				.insert(holes)
				.values({ course_id: testCourseId, hole_number: 1, par: 4 })
				.returning();
			const res = await request(app).get(`/api/golf/holes/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.hole_number).toBe(1);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/golf/holes/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/holes/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/holes", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/golf/holes").send({
				course_id: testCourseId,
				hole_number: 1,
				par: 5,
			});
			expect(res.status).toBe(201);
			expect(res.body.hole_number).toBe(1);
			expect(res.body.par).toBe(5);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/holes")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/holes/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(holes)
				.values({ course_id: testCourseId, hole_number: 1, par: 4 })
				.returning();
			const res = await request(app)
				.put(`/api/golf/holes/${rows[0].id}`)
				.send({ course_id: testCourseId, hole_number: 1, par: 5 });
			expect(res.status).toBe(200);
			expect(res.body.par).toBe(5);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/holes/999")
				.send({ course_id: testCourseId, hole_number: 1, par: 4 });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/holes/abc")
				.send({ course_id: testCourseId, hole_number: 1, par: 4 });
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/golf/holes/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/holes/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(holes)
				.values({ course_id: testCourseId, hole_number: 1, par: 4 })
				.returning();
			const res = await request(app).delete(`/api/golf/holes/${rows[0].id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(holes)
				.where(sql`${holes.id} = ${rows[0].id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/holes/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/holes/abc");
			expect(res.status).toBe(400);
		});
	});
});
