import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { courses, holes, rounds, scores } from "../../../db/schema/golf.js";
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
	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
	});

	describe("GET /api/golf/courses", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/courses");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("コース一覧を返す", async () => {
			await db
				.insert(courses)
				.values([{ name: "Course 1" }, { name: "Course 2" }]);
			const res = await request(app).get("/api/golf/courses");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/golf/courses/:id", () => {
		it("指定IDのコースを返す", async () => {
			const rows = await db
				.insert(courses)
				.values({ name: "Test Course", address: "Tokyo" })
				.returning();
			const res = await request(app).get(`/api/golf/courses/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Test Course");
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
				name: "New Course",
				address: "Osaka",
				latitude: 34.6937,
				longitude: 135.5023,
			});
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("New Course");
		});

		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app)
				.post("/api/golf/courses")
				.send({ name: "Minimal Course" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("Minimal Course");
			expect(res.body.address).toBeNull();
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
			const rows = await db.insert(courses).values({ name: "Old" }).returning();
			const res = await request(app)
				.put(`/api/golf/courses/${rows[0].id}`)
				.send({ name: "Updated", address: "Kyoto" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/courses/999")
				.send({ name: "Updated" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/courses/abc")
				.send({ name: "Updated" });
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
				.values({ name: "Delete Me" })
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
