import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	assets,
	categories,
	categoryGroups,
	itemCategories,
	monthlyMemos,
	records,
} from "../../../db/schema/money.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	deleteItemCategory,
	getItemCategories,
	getItemCategoryById,
	upsertItemCategory,
} from "./item-categories.controller.js";

const app = express();
app.use(express.json());

app.get("/api/money/item-categories", asyncHandler(getItemCategories));
app.get("/api/money/item-categories/:id", asyncHandler(getItemCategoryById));
app.put("/api/money/item-categories", asyncHandler(upsertItemCategory));
app.delete("/api/money/item-categories/:id", asyncHandler(deleteItemCategory));
app.use(errorHandler);

describe("money.item-categories.controller", () => {
	let testGroupId: number;
	let testCategoryId: number;

	beforeEach(async () => {
		await db.delete(records);
		await db.delete(itemCategories);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);

		const categoryGroupRows = await db
			.insert(categoryGroups)
			.values({
				name: "Food",
				type: "expense",
				color: "#FF5733",
				material_icon_name: "restaurant",
			})
			.returning();
		testGroupId = categoryGroupRows[0].id;
		const categoryRows = await db
			.insert(categories)
			.values({
				name: "Groceries",
				group_id: testGroupId,
			})
			.returning();
		testCategoryId = categoryRows[0].id;
	});

	describe("GET /api/money/item-categories", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/money/item-categories");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("品目カテゴリ一覧を返す", async () => {
			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Dining Out", category_id: testCategoryId },
			]);

			const res = await request(app).get("/api/money/item-categories");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("すべてのパラメータ条件を適用して品目カテゴリ一覧を返す", async () => {
			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Dining Out", category_id: testCategoryId },
			]);

			const res = await request(app).get(
				`/api/money/item-categories?search=ries&category_id=${testCategoryId}&limit=10`,
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("Groceries");
		});

		it("パラメータ名のみ設定して品目カテゴリ一覧を返す", async () => {
			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Dining Out", category_id: testCategoryId },
			]);

			const res = await request(app).get(
				`/api/money/item-categories?search=&category_id=&limit=`,
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("不正なクエリパラメータ（limit）で400を返す", async () => {
			const res = await request(app).get(
				"/api/money/item-categories?limit=abc",
			);
			expect(res.status).toBe(400);
		});

		it("不正なクエリパラメータ（category_id）で400を返す", async () => {
			const res = await request(app).get(
				"/api/money/item-categories?category_id=abc",
			);
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/money/item-categories/:id", () => {
		it("指定IDの品目カテゴリを返す", async () => {
			const itemCategory = await db
				.insert(itemCategories)
				.values({
					name: "Bus",
					category_id: testCategoryId,
				})
				.returning();
			const res = await request(app).get(
				`/api/money/item-categories/${itemCategory[0].id}`,
			);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Bus");
		});

		it("存在しないIDの場合は404を返す", async () => {
			const res = await request(app).get("/api/money/item-categories/9999");
			expect(res.status).toBe(404);
		});
	});
});
