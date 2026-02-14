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
} from "../../../db/schema/money.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	deleteRecord,
	getAllRecords,
	getRecordById,
	upsertRecord,
} from "./records.controller.js";

const app = express();
app.use(express.json());

app.get("/api/money/records", asyncHandler(getAllRecords));
app.get("/api/money/records/:id", asyncHandler(getRecordById));
app.put("/api/money/records", asyncHandler(upsertRecord));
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
					year: 2024,
					month: 1,
				},
				{
					category_id: testCategoryId,
					amount: 2000,
					year: 2024,
					month: 1,
				},
			]);
			const res = await request(app).get("/api/money/records");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("期間フィルタで絞り込む", async () => {
			await db.insert(records).values([
				{
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
				},
				{
					category_id: testCategoryId,
					amount: 2000,
					year: 2024,
					month: 2,
				},
				{
					category_id: testCategoryId,
					amount: 3000,
					year: 2024,
					month: 3,
				},
			]);
			const res = await request(app).get(
				"/api/money/records?start_year=2024&start_month=2&end_year=2024&end_month=3",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body[0].amount).toBe(2000);
			expect(res.body[1].amount).toBe(3000);
		});
	});

	describe("GET /api/money/records/:id", () => {
		it("指定IDのレコードを返す", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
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

	describe("PUT /api/money/records (upsert)", () => {
		it("新規作成できる", async () => {
			const res = await request(app).put("/api/money/records").send({
				category_id: testCategoryId,
				amount: 1000,
				year: 2024,
				month: 1,
			});

			expect(res.status).toBe(200);
			expect(res.body.amount).toBe(1000);
		});

		it("同じyear+monthに対して更新できる", async () => {
			// 最初に作成
			await request(app).put("/api/money/records").send({
				category_id: testCategoryId,
				amount: 1000,
				year: 2024,
				month: 1,
			});

			// 同じyear+monthで更新
			const res = await request(app).put("/api/money/records").send({
				category_id: testCategoryId,
				amount: 2000,
				year: 2024,
				month: 1,
			});

			expect(res.status).toBe(200);
			expect(res.body.amount).toBe(2000);

			// 1件のみ存在することを確認
			const all = await request(app).get("/api/money/records");
			expect(all.body.length).toBe(1);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.put("/api/money/records")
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
					year: 2024,
					month: 1,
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
