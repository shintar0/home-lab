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

		it("不正なIDの場合は400を返す", async () => {
			const res = await request(app).get("/api/money/item-categories/invalid");
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/money/item-categories - 品目カテゴリ作成・更新", () => {
		it("新規作成できる（idなし）", async () => {
			const res = await request(app)
				.put("/api/money/item-categories")
				.send({ name: "新品目", category_id: testCategoryId });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("新品目");
			expect(res.body.category_id).toBe(testCategoryId);
		});

		it("既存IDを指定すると更新できる", async () => {
			const [inserted] = await db
				.insert(itemCategories)
				.values({ name: "旧品目", category_id: testCategoryId })
				.returning();

			const res = await request(app)
				.put(`/api/money/item-categories?id=${inserted.id}`)
				.send({ name: "新品目名", category_id: testCategoryId });
			expect(res.status).toBe(200);
			expect(res.body.id).toBe(inserted.id);
			expect(res.body.name).toBe("新品目名");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.put("/api/money/item-categories")
				.send({ name: "品目だけでcategory_idなし" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/money/item-categories/:id - 品目カテゴリ削除", () => {
		it("削除できる", async () => {
			const [inserted] = await db
				.insert(itemCategories)
				.values({ name: "削除対象", category_id: testCategoryId })
				.returning();

			const res = await request(app).delete(
				`/api/money/item-categories/${inserted.id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/money/item-categories/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete(
				"/api/money/item-categories/invalid",
			);
			expect(res.status).toBe(400);
		});
	});
});
