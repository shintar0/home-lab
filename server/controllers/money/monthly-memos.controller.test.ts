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
	deleteMonthlyMemo,
	getAllMonthlyMemos,
	getMonthlyMemoById,
	upsertMonthlyMemo,
} from "./monthly-memos.controller.js";

const app = express();
app.use(express.json());

app.get("/api/money/monthly-memos", asyncHandler(getAllMonthlyMemos));
app.get("/api/money/monthly-memos/:id", asyncHandler(getMonthlyMemoById));
app.put("/api/money/monthly-memos", asyncHandler(upsertMonthlyMemo));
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

		it("期間フィルタで絞り込む", async () => {
			await db.insert(monthlyMemos).values([
				{ year: 2024, month: 1, memo: "January memo" },
				{ year: 2024, month: 2, memo: "February memo" },
				{ year: 2024, month: 3, memo: "March memo" },
			]);
			const res = await request(app).get(
				"/api/money/monthly-memos?start_year=2024&start_month=2&end_year=2024&end_month=3",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body[0].memo).toBe("February memo");
			expect(res.body[1].memo).toBe("March memo");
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

	describe("PUT /api/money/monthly-memos (upsert)", () => {
		it("新規作成できる", async () => {
			const res = await request(app).put("/api/money/monthly-memos").send({
				year: 2024,
				month: 1,
				memo: "January memo",
			});

			expect(res.status).toBe(200);
			expect(res.body.memo).toBe("January memo");
		});

		it("同じyear+monthに対して更新できる", async () => {
			// 最初に作成
			await request(app).put("/api/money/monthly-memos").send({
				year: 2024,
				month: 1,
				memo: "January memo",
			});

			// 同じyear+monthで更新
			const res = await request(app).put("/api/money/monthly-memos").send({
				year: 2024,
				month: 1,
				memo: "Updated memo",
			});

			expect(res.status).toBe(200);
			expect(res.body.memo).toBe("Updated memo");

			// 1件のみ存在することを確認
			const all = await request(app).get("/api/money/monthly-memos");
			expect(all.body.length).toBe(1);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.put("/api/money/monthly-memos")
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

	describe("ロック保護: ロック中の月は更新・削除不可", () => {
		it("ロック中の月に PUT /monthly-memos → 403", async () => {
			await db.insert(assets).values({
				year: 2024,
				month: 1,
				cash: 0,
				investment: 0,
				points: 0,
				locked: 1,
			});

			const res = await request(app).put("/api/money/monthly-memos").send({
				year: 2024,
				month: 1,
				memo: "prohibited update",
			});

			expect(res.status).toBe(403);
		});

		it("ロック中の月のメモを DELETE → 403", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();

			await db.insert(assets).values({
				year: 2024,
				month: 1,
				cash: 0,
				investment: 0,
				points: 0,
				locked: 1,
			});

			const res = await request(app).delete(
				`/api/money/monthly-memos/${rows[0].id}`,
			);
			expect(res.status).toBe(403);
		});
	});
});
