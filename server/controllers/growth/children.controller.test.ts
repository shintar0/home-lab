import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { children, records } from "../../../db/schema/growth.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createChildController,
	deleteChildController,
	getChildByIdController,
	getChildrenController,
	updateChildController,
} from "./children.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/growth/children", asyncHandler(getChildrenController));
app.get("/api/growth/children/:id", asyncHandler(getChildByIdController));
app.post("/api/growth/children", asyncHandler(createChildController));
app.put("/api/growth/children/:id", asyncHandler(updateChildController));
app.delete("/api/growth/children/:id", asyncHandler(deleteChildController));
app.use(errorHandler);

describe("growth.children.controller", () => {
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(children);
	});

	describe("GET /api/growth/children", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/growth/children");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("子供一覧を返す", async () => {
			await db.insert(children).values([
				{ name: "Child 1", birth_date: new Date("2020-01-01"), sex: "male" },
				{ name: "Child 2", birth_date: new Date("2021-06-15"), sex: "female" },
			]);
			const res = await request(app).get("/api/growth/children");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/growth/children/:id", () => {
		it("指定IDの子供を返す", async () => {
			const rows = await db
				.insert(children)
				.values({
					name: "Test Child",
					birth_date: new Date("2020-01-01"),
					sex: "male",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/growth/children/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Test Child");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/growth/children/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/growth/children/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/growth/children", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/growth/children").send({
				name: "New Child",
				birth_date: "2020-01-01",
				sex: "male",
			});

			expect(res.status).toBe(201);
			expect(res.body.name).toBe("New Child");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/growth/children")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});

		it("不正な性別 → 400", async () => {
			const res = await request(app).post("/api/growth/children").send({
				name: "Test Child",
				birth_date: "2020-01-01",
				sex: "unknown",
			});

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/growth/children/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(children)
				.values({
					name: "Old Name",
					birth_date: new Date("2020-01-01"),
					sex: "male",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/growth/children/${id}`).send({
				name: "Updated Name",
				birth_date: "2021-06-15",
				sex: "male",
			});

			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated Name");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/growth/children/999").send({
				name: "Test",
				birth_date: "2020-01-01",
				sex: "male",
			});
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/growth/children/abc").send({
				name: "Test",
				birth_date: "2020-01-01",
				sex: "male",
			});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/growth/children/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(children)
				.values({
					name: "Delete Me",
					birth_date: new Date("2020-01-01"),
					sex: "male",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/growth/children/${id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/growth/children/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/growth/children/abc");
			expect(res.status).toBe(400);
		});
	});
});
