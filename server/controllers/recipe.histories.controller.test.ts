import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, menus, stores } from "../../db/schema/recipe.js";
import {
	createRecipeHistory,
	deleteRecipeHistory,
	getAllRecipeHistories,
	getRecipeHistoryById,
	updateRecipeHistory,
} from "../controllers/recipe.histories.controller.js";
import { db } from "../db.js";
import { errorHandler } from "../middlewares/errorHandler.js";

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
	let testStoreId: number;

	beforeEach(async () => {
		await db.delete(histories);
		await db.delete(stores);
		await db.delete(menus);

		// テスト用のメニューを作成
		const menuRows = await db
			.insert(menus)
			.values({ name: "Test Menu" })
			.returning();
		testMenuId = menuRows[0].id;

		// テスト用の店舗を作成
		const storeRows = await db
			.insert(stores)
			.values({ name: "Test Store" })
			.returning();
		testStoreId = storeRows[0].id;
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
					ate_at: new Date("2024-01-01"),
					note: "History 1",
				},
				{
					menu_id: testMenuId,
					ate_at: new Date("2024-01-02"),
				},
			]);
			const res = await request(app).get("/api/recipe/histories");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/recipe/histories/:id", () => {
		it("指定IDの履歴を返す", async () => {
			const rows = await db
				.insert(histories)
				.values({
					menu_id: testMenuId,
					ate_at: new Date("2024-01-01"),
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
			const res = await request(app)
				.post("/api/recipe/histories")
				.send({
					ate_at: new Date("2024-01-01T12:00:00Z"),
					store_id: testStoreId,
					menu_id: testMenuId,
					note: "New History",
				});

			expect(res.status).toBe(201);
			expect(res.body.note).toBe("New History");
			expect(res.body.menu_id).toBe(testMenuId);
			expect(res.body.store_id).toBe(testStoreId);
		});

		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app)
				.post("/api/recipe/histories")
				.send({
					ate_at: new Date("2024-01-01T12:00:00Z"),
					menu_id: testMenuId,
				});

			expect(res.status).toBe(201);
			expect(res.body.menu_id).toBe(testMenuId);
			expect(res.body.store_id).toBeNull();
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
					ate_at: new Date("2024-01-01"),
					note: "Old",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/recipe/histories/${id}`).send({
				menu_id: testMenuId,
				store_id: testStoreId,
				ate_at: "2024-01-02T12:00:00Z",
				note: "Updated",
			});

			expect(res.status).toBe(200);
			expect(res.body.note).toBe("Updated");
			expect(res.body.store_id).toBe(testStoreId);
		});

		it("更新できる（最低限のフィールド）", async () => {
			const rows = await db
				.insert(histories)
				.values({
					menu_id: testMenuId,
					store_id: testStoreId,
					ate_at: new Date("2024-01-01"),
					note: "Old",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/recipe/histories/${id}`).send({
				menu_id: testMenuId,
				ate_at: "2024-01-02T12:00:00Z",
			});

			expect(res.status).toBe(200);
			expect(res.body.store_id).toBeNull();
			expect(res.body.note).toBeNull();
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/recipe/histories/999").send({
				menu_id: testMenuId,
				store_id: null,
				ate_at: "2024-01-01T12:00:00Z",
				note: "Updated",
			});

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/recipe/histories/abc").send({
				menu_id: testMenuId,
				store_id: null,
				ate_at: "2024-01-01T12:00:00Z",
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
					ate_at: new Date("2024-01-01"),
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
