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
	createCourse,
	deleteCourse,
	getAllCourses,
	getCourseById,
	updateCourse,
} from "./courses.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/courses", asyncHandler(getAllCourses));
app.get("/api/golf/courses/:id", asyncHandler(getCourseById));
app.post("/api/golf/courses", asyncHandler(createCourse));
app.put("/api/golf/courses/:id", asyncHandler(updateCourse));
app.delete("/api/golf/courses/:id", asyncHandler(deleteCourse));
app.use(errorHandler);

describe("golf.courses.controller", () => {
	let testClubId: number;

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
	});

	describe("GET /api/golf/courses", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/courses");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("コース一覧を返す", async () => {
			await db.insert(courses).values([
				{ club_id: testClubId, name: "Course 1" },
				{ club_id: testClubId, name: "Course 2" },
			]);
			const res = await request(app).get("/api/golf/courses");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/golf/courses/:id", () => {
		it("指定IDのコースを返す", async () => {
			const rows = await db
				.insert(courses)
				.values({ club_id: testClubId, name: "Test Course", hole_count: 18 })
				.returning();
			const res = await request(app).get(`/api/golf/courses/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Test Course");
			expect(res.body.hole_count).toBe(18);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/golf/courses/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/courses/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/courses", () => {
		it("新規作成できる（全フィールド）", async () => {
			const res = await request(app).post("/api/golf/courses").send({
				club_id: testClubId,
				name: "New Course",
				hole_count: 18,
			});
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("New Course");
			expect(res.body.hole_count).toBe(18);
		});

		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app)
				.post("/api/golf/courses")
				.send({ club_id: testClubId, name: "Minimal Course" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("Minimal Course");
			expect(res.body.hole_count).toBe(9);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/courses")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/courses/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(courses)
				.values({ club_id: testClubId, name: "Old" })
				.returning();
			const res = await request(app)
				.put(`/api/golf/courses/${rows[0].id}`)
				.send({ club_id: testClubId, name: "Updated", hole_count: 18 });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated");
			expect(res.body.hole_count).toBe(18);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/courses/999")
				.send({ club_id: testClubId, name: "Updated" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/courses/abc")
				.send({ club_id: testClubId, name: "Updated" });
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/golf/courses/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/courses/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(courses)
				.values({ club_id: testClubId, name: "Delete Me" })
				.returning();
			const res = await request(app).delete(`/api/golf/courses/${rows[0].id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(courses)
				.where(sql`${courses.id} = ${rows[0].id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/courses/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/courses/abc");
			expect(res.status).toBe(400);
		});
	});
});
