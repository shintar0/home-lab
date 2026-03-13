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
	createCategoryGroup,
	deleteCategoryGroup,
	getAllCategoryGroups,
	getCategoryGroupById,
	updateCategoryGroup,
} from "./category-groups.controller.js";

const app = express();
app.use(express.json());

app.get("/api/money/category-groups", asyncHandler(getAllCategoryGroups));
app.get("/api/money/category-groups/:id", asyncHandler(getCategoryGroupById));
app.post("/api/money/category-groups", asyncHandler(createCategoryGroup));
app.put("/api/money/category-groups/:id", asyncHandler(updateCategoryGroup));
app.delete("/api/money/category-groups/:id", asyncHandler(deleteCategoryGroup));
app.use(errorHandler);

describe("money.category-groups.controller", () => {
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);
	});

	describe("GET /api/money/category-groups", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/money/category-groups");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("カテゴリグループ一覧を返す", async () => {
			await db.insert(categoryGroups).values([
				{
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
				},
				{
					name: "Salary",
					type: "income",
					color: "#33FF57",
					material_icon_name: "work",
				},
			]);
			const res = await request(app).get("/api/money/category-groups");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			// name 昇順で並ぶ
			expect(res.body[0].name).toBe("Food");
			expect(res.body[1].name).toBe("Salary");
		});
	});

	describe("GET /api/money/category-groups/:id", () => {
		it("指定IDのカテゴリグループを返す", async () => {
			const rows = await db
				.insert(categoryGroups)
				.values({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/money/category-groups/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Food");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/money/category-groups/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/money/category-groups/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/money/category-groups", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/money/category-groups").send({
				name: "Food",
				type: "expense",
				color: "#FF5733",
				material_icon_name: "restaurant",
				enabled: 1,
				budget: 50000,
			});

			expect(res.status).toBe(201);
			expect(res.body.name).toBe("Food");
			expect(res.body.budget).toBe(50000);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/money/category-groups")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/money/category-groups/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(categoryGroups)
				.values({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					budget: 50000,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app)
				.put(`/api/money/category-groups/${id}`)
				.send({
					name: "Updated Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					enabled: 1,
					budget: 60000,
				});

			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated Food");
			expect(res.body.budget).toBe(60000);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/money/category-groups/999")
				.send({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					enabled: 1,
				});

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/money/category-groups/abc")
				.send({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					enabled: 1,
				});

			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/money/category-groups/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/money/category-groups/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(categoryGroups)
				.values({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/money/category-groups/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(categoryGroups)
				.where(sql`${categoryGroups.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/money/category-groups/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/money/category-groups/abc");
			expect(res.status).toBe(400);
		});
	});
});
