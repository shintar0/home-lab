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
	createMonthlyMemo,
	deleteMonthlyMemo,
	getAllMonthlyMemos,
	getMonthlyMemoById,
	updateMonthlyMemo,
} from "../controllers/money.monthly-memos.controller.js";
import { db } from "../db.js";
import { errorHandler } from "../middlewares/errorHandler.js";

const app = express();
app.use(express.json());

app.get("/api/money/monthly-memos", asyncHandler(getAllMonthlyMemos));
app.get("/api/money/monthly-memos/:id", asyncHandler(getMonthlyMemoById));
app.post("/api/money/monthly-memos", asyncHandler(createMonthlyMemo));
app.put("/api/money/monthly-memos/:id", asyncHandler(updateMonthlyMemo));
app.delete("/api/money/monthly-memos/:id", asyncHandler(deleteMonthlyMemo));
app.use(errorHandler);

describe("money.monthly-memos.controller", () => {
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);
	});

	describe("GET /api/money/monthly-memos", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/money/monthly-memos");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("月間メモ一覧を返す", async () => {
			await db.insert(monthlyMemos).values([
				{ year: 2024, month: 1, memo: "January memo" },
				{ year: 2024, month: 2, memo: "February memo" },
			]);
			const res = await request(app).get("/api/money/monthly-memos");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/money/monthly-memos/:id", () => {
		it("指定IDの月間メモを返す", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/money/monthly-memos/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.memo).toBe("January memo");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/money/monthly-memos/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/money/monthly-memos/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/money/monthly-memos", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/money/monthly-memos").send({
				year: 2024,
				month: 1,
				memo: "January memo",
			});

			expect(res.status).toBe(201);
			expect(res.body.memo).toBe("January memo");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/money/monthly-memos")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/money/monthly-memos/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();
			const id = rows[0].id;

			const res = await request(app)
				.put(`/api/money/monthly-memos/${id}`)
				.send({
					year: 2024,
					month: 1,
					memo: "Updated memo",
				});

			expect(res.status).toBe(200);
			expect(res.body.memo).toBe("Updated memo");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/money/monthly-memos/999").send({
				year: 2024,
				month: 1,
				memo: "memo",
			});

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/money/monthly-memos/abc").send({
				year: 2024,
				month: 1,
				memo: "memo",
			});

			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/money/monthly-memos/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/money/monthly-memos/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/money/monthly-memos/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(monthlyMemos)
				.where(sql`${monthlyMemos.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/money/monthly-memos/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/money/monthly-memos/abc");
			expect(res.status).toBe(400);
		});
	});
});
