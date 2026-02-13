import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, stores } from "../../db/schema/recipe.js";
import {
	createRecipeStore,
	deleteRecipeStore,
	getAllRecipeStores,
	getRecipeStoreById,
	updateRecipeStore,
} from "../controllers/recipe.stores.controller.js";
import { db } from "../db.js";
import { errorHandler } from "../middlewares/errorHandler.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/recipe/stores", asyncHandler(getAllRecipeStores));
app.get("/api/recipe/stores/:id", asyncHandler(getRecipeStoreById));
app.post("/api/recipe/stores", asyncHandler(createRecipeStore));
app.put("/api/recipe/stores/:id", asyncHandler(updateRecipeStore));
app.delete("/api/recipe/stores/:id", asyncHandler(deleteRecipeStore));
app.use(errorHandler);

describe("recipe.stores.controller", () => {
	beforeEach(async () => {
		await db.delete(histories);
		await db.delete(stores);
	});

	describe("GET /api/recipe/stores", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/recipe/stores");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("店舗一覧を返す", async () => {
			await db
				.insert(stores)
				.values([{ name: "Store 1" }, { name: "Store 2" }]);
			const res = await request(app).get("/api/recipe/stores");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/recipe/stores/:id", () => {
		it("指定IDの店舗を返す", async () => {
			const rows = await db
				.insert(stores)
				.values({
					name: "Store 1",
					address: "Tokyo",
					latitude: 35.6762,
					longitude: 139.6503,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/recipe/stores/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Store 1");
			expect(res.body.address).toBe("Tokyo");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/recipe/stores/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/recipe/stores/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/recipe/stores", () => {
		it("新規作成できる（全フィールド）", async () => {
			const res = await request(app).post("/api/recipe/stores").send({
				name: "New Store",
				address: "Osaka",
				latitude: 34.6937,
				longitude: 135.5023,
			});

			expect(res.status).toBe(201);
			expect(res.body.name).toBe("New Store");
			expect(res.body.address).toBe("Osaka");
		});

		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app)
				.post("/api/recipe/stores")
				.send({ name: "Minimal Store" });

			expect(res.status).toBe(201);
			expect(res.body.name).toBe("Minimal Store");
			expect(res.body.address).toBeNull();
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/recipe/stores")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/recipe/stores/:id", () => {
		it("更新できる（全フィールド）", async () => {
			const rows = await db.insert(stores).values({ name: "Old" }).returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/recipe/stores/${id}`).send({
				name: "Updated",
				address: "Kyoto",
				latitude: 35.0116,
				longitude: 135.7681,
			});

			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated");
			expect(res.body.address).toBe("Kyoto");
			expect(res.body.latitude).toBe(35.0116);
			expect(res.body.longitude).toBe(135.7681);
		});

		it("更新できる（最低限のフィールド）", async () => {
			const rows = await db
				.insert(stores)
				.values({ name: "Old", address: "Tokyo" })
				.returning();
			const id = rows[0].id;

			const res = await request(app)
				.put(`/api/recipe/stores/${id}`)
				.send({ name: "Updated" });

			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated");
			expect(res.body.address).toBeNull();
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/recipe/stores/999")
				.send({ name: "Updated" });

			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/recipe/stores/abc")
				.send({ name: "Updated" });

			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/recipe/stores/1")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/recipe/stores/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(stores)
				.values({ name: "Delete Me" })
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/recipe/stores/${id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(stores)
				.where(sql`${stores.id} = ${id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/recipe/stores/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/recipe/stores/abc");
			expect(res.status).toBe(400);
		});
	});
});
