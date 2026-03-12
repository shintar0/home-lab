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
	createCategory,
	deleteCategory,
	getAllCategories,
	getCategoryById,
	updateCategory,
} from "./categories.controller.js";

const app = express();
app.use(express.json());

app.get("/api/money/categories", asyncHandler(getAllCategories));
app.get("/api/money/categories/:id", asyncHandler(getCategoryById));
app.post("/api/money/categories", asyncHandler(createCategory));
app.put("/api/money/categories/:id", asyncHandler(updateCategory));
app.delete("/api/money/categories/:id", asyncHandler(deleteCategory));
app.use(errorHandler);

describe("money.categories.controller", () => {
	let testGroupId: number;

	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);

		const rows = await db
			.insert(categoryGroups)
			.values({
				name: "Food",
				type: "expense",
				color: "#FF5733",
				material_icon_name: "restaurant",
			})
			.returning();
		testGroupId = rows[0].id;
	});

	describe("GET /api/money/categories", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/money/categories");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("カテゴリ一覧を返す", async () => {
			await db.insert(categories).values([
				{ name: "Lunch", group_id: testGroupId, enabled: 1, budget: 10000 },
				{ name: "Dinner", group_id: testGroupId, enabled: 1, budget: 20000 },
			]);
			const res = await request(app).get("/api/money/categories");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("disabled カテゴリは enabled カテゴリより後に並ぶ", async () => {
			// Breakfastは budget が最大だが disabled なので後ろに来るはず
			await db.insert(categories).values([
				{ name: "Breakfast", group_id: testGroupId, enabled: 0, budget: 50000 },
				{ name: "Lunch", group_id: testGroupId, enabled: 1, budget: 10000 },
				{ name: "Dinner", group_id: testGroupId, enabled: 1, budget: 20000 },
			]);
			const res = await request(app).get("/api/money/categories");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(3);
			// 有効なカテゴリが先、無効なカテゴリが末尾
			expect(res.body[0].name).toBe("Dinner");
			expect(res.body[1].name).toBe("Lunch");
			expect(res.body[2].name).toBe("Breakfast");
		});
	});

	describe("GET /api/money/categories/:id", () => {
		it("指定IDのカテゴリを返す", async () => {
			const rows = await db
				.insert(categories)
				.values({
					name: "Lunch",
					group_id: testGroupId,
					enabled: 1,
					budget: 10000,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/money/categories/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Lunch");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/money/categories/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/money/categories/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/money/categories", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/money/categories").send({
				name: "Lunch",
				group_id: testGroupId,
				enabled: 1,
				budget: 10000,
			});

			expect(res.status).toBe(201);
			expect(res.body.name).toBe("Lunch");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/money/categories")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/money/categories/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(categories)
				.values({
					name: "Lunch",
					group_id: testGroupId,
					enabled: 1,
					budget: 10000,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/money/categories/${id}`).send({
				name: "Updated Lunch",
				group_id: testGroupId,
				enabled: 1,
				budget: 15000,
			});

			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated Lunch");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/money/categories/999").send({
				name: "Lunch",
				group_id: testGroupId,
				enabled: 1,
				budget: 10000,
			});

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/money/categories/abc").send({
				name: "Lunch",
				group_id: testGroupId,
				enabled: 1,
				budget: 10000,
			});

			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/money/categories/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/money/categories/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(categories)
				.values({
					name: "Lunch",
					group_id: testGroupId,
					enabled: 1,
					budget: 10000,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/money/categories/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(categories)
				.where(sql`${categories.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/money/categories/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/money/categories/abc");
			expect(res.status).toBe(400);
		});
	});
});
