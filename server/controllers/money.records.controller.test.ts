import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	assets,
	categories,
	categoryGroups,
	monthlyMemos,
	records,
} from "../../db/schema/money.js";
import {
	createRecord,
	deleteRecord,
	getAllRecords,
	getRecordById,
	updateRecord,
} from "../controllers/money.records.controller.js";
import { db } from "../db.js";
import { errorHandler } from "../middlewares/errorHandler.js";

const app = express();
app.use(express.json());

app.get("/api/money/records", asyncHandler(getAllRecords));
app.get("/api/money/records/:id", asyncHandler(getRecordById));
app.post("/api/money/records", asyncHandler(createRecord));
app.put("/api/money/records/:id", asyncHandler(updateRecord));
app.delete("/api/money/records/:id", asyncHandler(deleteRecord));
app.use(errorHandler);

describe("money.records.controller", () => {
	let testCategoryId: number;

	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);

		const groupRows = await db
			.insert(categoryGroups)
			.values({
				name: "Food",
				type: "expense",
				color: "#FF5733",
				material_icon_name: "restaurant",
			})
			.returning();

		const categoryRows = await db
			.insert(categories)
			.values({ name: "Lunch", group_id: groupRows[0].id })
			.returning();
		testCategoryId = categoryRows[0].id;
	});

	describe("GET /api/money/records", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/money/records");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("レコード一覧を返す", async () => {
			await db.insert(records).values([
				{
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				},
				{
					category_id: testCategoryId,
					amount: 2000,
					evented_at: new Date("2024-01-02"),
				},
			]);
			const res = await request(app).get("/api/money/records");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/money/records/:id", () => {
		it("指定IDのレコードを返す", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/money/records/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.amount).toBe(1000);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/money/records/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/money/records/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/money/records", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/money/records").send({
				category_id: testCategoryId,
				amount: 1000,
				evented_at: "2024-01-01T12:00:00Z",
			});

			expect(res.status).toBe(201);
			expect(res.body.amount).toBe(1000);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/money/records")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/money/records/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/money/records/${id}`).send({
				category_id: testCategoryId,
				amount: 2000,
				evented_at: "2024-01-02T12:00:00Z",
			});

			expect(res.status).toBe(200);
			expect(res.body.amount).toBe(2000);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/money/records/999").send({
				category_id: testCategoryId,
				amount: 1000,
				evented_at: "2024-01-01T12:00:00Z",
			});

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/money/records/abc").send({
				category_id: testCategoryId,
				amount: 1000,
				evented_at: "2024-01-01T12:00:00Z",
			});

			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/money/records/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/money/records/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/money/records/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(records)
				.where(sql`${records.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/money/records/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/money/records/abc");
			expect(res.status).toBe(400);
		});
	});
});
