import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, menus, stores } from "../../db/schema/recipe.js";
import {
	createRecipeMenu,
	deleteRecipeMenu,
	getAllRecipeMenus,
	getRecipeMenuById,
	updateRecipeMenu,
} from "../controllers/recipe.menus.controller.js";
import { db } from "../db.js";
import { errorHandler } from "../middlewares/errorHandler.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/recipe/menus", asyncHandler(getAllRecipeMenus));
app.get("/api/recipe/menus/:id", asyncHandler(getRecipeMenuById));
app.post("/api/recipe/menus", asyncHandler(createRecipeMenu));
app.put("/api/recipe/menus/:id", asyncHandler(updateRecipeMenu));
app.delete("/api/recipe/menus/:id", asyncHandler(deleteRecipeMenu));
app.use(errorHandler);

describe("recipe.menus.controller", () => {
	beforeEach(async () => {
		await db.delete(histories);
		await db.delete(stores);
		await db.delete(menus);
	});

	describe("GET /api/recipe/menus", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/recipe/menus");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("メニュー一覧を返す", async () => {
			await db.insert(menus).values([{ name: "Menu 1" }, { name: "Menu 2" }]);
			const res = await request(app).get("/api/recipe/menus");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/recipe/menus/:id", () => {
		it("指定IDのメニューを返す", async () => {
			const rows = await db
				.insert(menus)
				.values({ name: "Menu 1" })
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/recipe/menus/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Menu 1");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/recipe/menus/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/recipe/menus/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/recipe/menus", () => {
		it("新規作成できる", async () => {
			const res = await request(app)
				.post("/api/recipe/menus")
				.send({ name: "New Menu" });

			expect(res.status).toBe(201);
			expect(res.body.name).toBe("New Menu");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/recipe/menus")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/recipe/menus/:id", () => {
		it("更新できる", async () => {
			const rows = await db.insert(menus).values({ name: "Old" }).returning();
			const id = rows[0].id;

			const res = await request(app)
				.put(`/api/recipe/menus/${id}`)
				.send({ name: "Updated" });

			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/recipe/menus/999")
				.send({ name: "Updated" });

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/recipe/menus/abc")
				.send({ name: "Updated" });

			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/recipe/menus/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/recipe/menus/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(menus)
				.values({ name: "Delete Me" })
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/recipe/menus/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(menus)
				.where(sql`${menus.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/recipe/menus/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/recipe/menus/abc");
			expect(res.status).toBe(400);
		});
	});
});
