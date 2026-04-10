import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { chainStores } from "../../../db/schema/chain.js";
import { histories, menus } from "../../../db/schema/recipe.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createRecipeHistory,
	deleteRecipeHistory,
	getAllRecipeHistories,
	getRecipeHistoryById,
	updateRecipeHistory,
} from "./histories.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/recipe/histories", asyncHandler(getAllRecipeHistories));
app.get("/api/recipe/histories/:id", asyncHandler(getRecipeHistoryById));
app.post("/api/recipe/histories", asyncHandler(createRecipeHistory));
app.put("/api/recipe/histories/:id", asyncHandler(updateRecipeHistory));
app.delete("/api/recipe/histories/:id", asyncHandler(deleteRecipeHistory));
app.use(errorHandler);

describe("recipe.histories.controller", () => {
	let testMenuId: number;
	let testChainId: number;

	beforeEach(async () => {
		await db.delete(histories);
		await db.delete(menus);
		await db.delete(chainStores);

		// テスト用のメニューを作成
		const menuRows = await db
			.insert(menus)
			.values({ name: "Test Menu" })
			.returning();
		testMenuId = menuRows[0].id;

		// テスト用のチェーン店を作成
		const chainRows = await db
			.insert(chainStores)
			.values({ name: "Test Chain" })
			.returning();
		testChainId = chainRows[0].id;
	});

	describe("GET /api/recipe/histories", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/recipe/histories");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("履歴一覧を返す", async () => {
			await db.insert(histories).values([
				{
					menu_id: testMenuId,
					ate_date: "2024-01-01",
					meal_type: "lunch",
					note: "History 1",
				},
				{
					menu_id: testMenuId,
					ate_date: "2024-01-02",
					meal_type: "dinner",
				},
			]);
			const res = await request(app).get("/api/recipe/histories");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
		it("食事日降順で返す", async () => {
			await db.insert(histories).values([
				{
					menu_id: testMenuId,
					ate_date: "2024-01-01",
					meal_type: "lunch",
					note: "First",
				},
				{
					menu_id: testMenuId,
					ate_date: "2024-01-02",
					meal_type: "dinner",
					note: "Second",
				},
			]);
			// 食事日が新しい順（降順）になっているか確認
			const res = await request(app).get("/api/recipe/histories");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body[0].note).toBe("Second");
			expect(res.body[1].note).toBe("First");
		});

		it("期間フィルタリングができる", async () => {
			await db.insert(histories).values([
				{
					menu_id: testMenuId,
					ate_date: "2024-01-01",
					meal_type: "lunch",
					note: "History 1",
				},
				{
					menu_id: testMenuId,
					ate_date: "2024-01-31",
					meal_type: "dinner",
					note: "History 2",
				},
				{
					menu_id: testMenuId,
					ate_date: "2024-02-01",
					meal_type: "lunch",
					note: "History 3",
				},
			]);

			const res = await request(app).get(
				"/api/recipe/histories?start_date=2024-01-10&end_date=2024-01-31",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].note).toBe("History 2");
		});
	});

	describe("GET /api/recipe/histories/:id", () => {
		it("指定IDの履歴を返す", async () => {
			const rows = await db
				.insert(histories)
				.values({
					menu_id: testMenuId,
					ate_date: "2024-01-01",
					meal_type: "lunch",
					note: "History 1",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/recipe/histories/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.note).toBe("History 1");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/recipe/histories/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/recipe/histories/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/recipe/histories", () => {
		it("新規作成できる（全フィールド）", async () => {
			const res = await request(app).post("/api/recipe/histories").send({
				ate_date: "2024-01-01T12:00:00Z",
				meal_type: "lunch",
				chain_id: testChainId,
				menu_id: testMenuId,
				note: "New History",
			});

			expect(res.status).toBe(201);
			expect(res.body.note).toBe("New History");
			expect(res.body.menu_id).toBe(testMenuId);
			expect(res.body.chain_id).toBe(testChainId);
		});

		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app).post("/api/recipe/histories").send({
				ate_date: "2024-01-01T12:00:00Z",
				meal_type: "lunch",
				menu_id: testMenuId,
			});

			expect(res.status).toBe(201);
			expect(res.body.menu_id).toBe(testMenuId);
			expect(res.body.chain_id).toBeNull();
			expect(res.body.note).toBeNull();
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/recipe/histories")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/recipe/histories/:id", () => {
		it("更新できる（全フィールド）", async () => {
			const rows = await db
				.insert(histories)
				.values({
					menu_id: testMenuId,
					ate_date: "2024-01-01",
					meal_type: "lunch",
					note: "Old",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/recipe/histories/${id}`).send({
				menu_id: testMenuId,
				chain_id: testChainId,
				ate_date: "2024-01-02",
				meal_type: "dinner",
				note: "Updated",
			});

			expect(res.status).toBe(200);
			expect(res.body.note).toBe("Updated");
			expect(res.body.chain_id).toBe(testChainId);
		});

		it("更新できる（最低限のフィールド）", async () => {
			const rows = await db
				.insert(histories)
				.values({
					menu_id: testMenuId,
					chain_id: testChainId,
					ate_date: "2024-01-01",
					meal_type: "lunch",
					note: "Old",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/recipe/histories/${id}`).send({
				menu_id: testMenuId,
				ate_date: "2024-01-02",
				meal_type: "dinner",
			});

			expect(res.status).toBe(200);
			expect(res.body.chain_id).toBeNull();
			expect(res.body.note).toBeNull();
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/recipe/histories/999").send({
				menu_id: testMenuId,
				chain_id: null,
				ate_date: "2024-01-01",
				meal_type: "lunch",
				note: "Updated",
			});

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/recipe/histories/abc").send({
				menu_id: testMenuId,
				chain_id: null,
				ate_date: "2024-01-01",
				meal_type: "lunch",
				note: "Updated",
			});

			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/recipe/histories/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/recipe/histories/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(histories)
				.values({
					menu_id: testMenuId,
					ate_date: "2024-01-01",
					meal_type: "lunch",
					note: "Delete Me",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/recipe/histories/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(histories)
				.where(sql`${histories.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/recipe/histories/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/recipe/histories/abc");
			expect(res.status).toBe(400);
		});
	});
});
