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
	deleteAsset,
	getAllAssets,
	getAssetById,
	lockMonth,
	upsertAsset,
} from "./assets.controller.js";

const app = express();
app.use(express.json());

app.get("/api/money/assets", asyncHandler(getAllAssets));
app.get("/api/money/assets/:id", asyncHandler(getAssetById));
app.put("/api/money/assets", asyncHandler(upsertAsset));
app.delete("/api/money/assets/:id", asyncHandler(deleteAsset));
app.put("/api/money/lock", asyncHandler(lockMonth));
app.use(errorHandler);

describe("money.assets.controller", () => {
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);
	});

	describe("GET /api/money/assets", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/money/assets");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("資産一覧を返す", async () => {
			await db.insert(assets).values([
				{ year: 2024, month: 1, cash: 100000, investment: 50000, points: 1000 },
				{ year: 2024, month: 2, cash: 110000, investment: 55000, points: 1200 },
			]);
			const res = await request(app).get("/api/money/assets");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("期間フィルタで絞り込む", async () => {
			await db.insert(assets).values([
				{ year: 2024, month: 1, cash: 100000, investment: 50000, points: 1000 },
				{ year: 2024, month: 2, cash: 110000, investment: 55000, points: 1200 },
				{ year: 2024, month: 3, cash: 120000, investment: 60000, points: 1500 },
			]);
			const res = await request(app).get(
				"/api/money/assets?start_year=2024&start_month=1&end_year=2024&end_month=2",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body[0].month).toBe(1);
			expect(res.body[1].month).toBe(2);
		});
	});

	describe("GET /api/money/assets/:id", () => {
		it("指定IDの資産を返す", async () => {
			const rows = await db
				.insert(assets)
				.values({
					year: 2024,
					month: 1,
					cash: 100000,
					investment: 50000,
					points: 1000,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/money/assets/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.cash).toBe(100000);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/money/assets/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/money/assets/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/money/assets (upsert)", () => {
		it("新規作成できる", async () => {
			const res = await request(app).put("/api/money/assets").send({
				year: 2024,
				month: 1,
				cash: 100000,
				investment: 50000,
				points: 1000,
			});

			expect(res.status).toBe(200);
			expect(res.body.cash).toBe(100000);
		});

		it("同じyear+monthに対して更新できる", async () => {
			// 最初に作成
			await request(app).put("/api/money/assets").send({
				year: 2024,
				month: 1,
				cash: 100000,
				investment: 50000,
				points: 1000,
			});

			// 同じyear+monthで更新
			const res = await request(app).put("/api/money/assets").send({
				year: 2024,
				month: 1,
				cash: 200000,
				investment: 60000,
				points: 1500,
			});

			expect(res.status).toBe(200);
			expect(res.body.cash).toBe(200000);

			// 1件のみ存在することを確認
			const all = await request(app).get("/api/money/assets");
			expect(all.body.length).toBe(1);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.put("/api/money/assets")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/money/assets/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(assets)
				.values({
					year: 2024,
					month: 1,
					cash: 100000,
					investment: 50000,
					points: 1000,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/money/assets/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(assets)
				.where(sql`${assets.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/money/assets/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/money/assets/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/money/lock", () => {
		it("ロックできる", async () => {
			await db.insert(assets).values({
				year: 2024,
				month: 1,
				cash: 100000,
				investment: 50000,
				points: 1000,
			});

			const res = await request(app)
				.put("/api/money/lock")
				.send({ year: 2024, month: 1, locked: 1 });

			expect(res.status).toBe(200);
			expect(res.body.locked).toBe(1);
		});

		it("ロック解除できる", async () => {
			await db.insert(assets).values({
				year: 2024,
				month: 1,
				cash: 100000,
				investment: 50000,
				points: 1000,
				locked: 1,
			});

			const res = await request(app)
				.put("/api/money/lock")
				.send({ year: 2024, month: 1, locked: 0 });

			expect(res.status).toBe(200);
			expect(res.body.locked).toBe(0);
		});

		it("資産未登録の月もロックできる（0で初期化して作成）", async () => {
			const res = await request(app)
				.put("/api/money/lock")
				.send({ year: 2024, month: 3, locked: 1 });

			expect(res.status).toBe(200);
			expect(res.body.locked).toBe(1);
			expect(res.body.cash).toBe(0);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.put("/api/money/lock")
				.send({ year: 2024 });

			expect(res.status).toBe(400);
		});
	});

	describe("ロック保護: ロック中の月は更新・削除不可", () => {
		it("ロック中の月に PUT /assets → 403", async () => {
			await db.insert(assets).values({
				year: 2024,
				month: 1,
				cash: 100000,
				investment: 50000,
				points: 1000,
				locked: 1,
			});

			const res = await request(app).put("/api/money/assets").send({
				year: 2024,
				month: 1,
				cash: 200000,
				investment: 60000,
				points: 2000,
			});

			expect(res.status).toBe(403);
		});

		it("ロック中の月の資産を DELETE → 403", async () => {
			const rows = await db
				.insert(assets)
				.values({
					year: 2024,
					month: 1,
					cash: 100000,
					investment: 50000,
					points: 1000,
					locked: 1,
				})
				.returning();

			const res = await request(app).delete(`/api/money/assets/${rows[0].id}`);
			expect(res.status).toBe(403);
		});
	});
});
