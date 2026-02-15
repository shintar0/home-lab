import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, menus, stores } from "../../../db/schema/recipe.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import { getRecommendation } from "./recommendation.controller.js";

const app = express();
app.use(express.json());

app.get("/api/recipe/recommendation", asyncHandler(getRecommendation));
app.use(errorHandler);

describe("recipe.recommendation.controller", () => {
	beforeEach(async () => {
		await db.delete(histories);
		await db.delete(menus);
		await db.delete(stores);
	});

	describe("GET /api/recipe/recommendation", () => {
		it("メニューがない場合、nullを返す", async () => {
			const res = await request(app).get("/api/recipe/recommendation");
			expect(res.status).toBe(200);
			expect(res.body).toBeNull();
		});

		it("おすすめメニューがある場合、正しいレスポンスを返す", async () => {
			// 1ヶ月以上前に食べたメニューを作成
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Old Menu" }])
				.returning();

			const twoMonthsAgo = new Date();
			twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
			await db.insert(histories).values({
				menu_id: menuRows[0].id,
				ate_date: twoMonthsAgo.toISOString().split("T")[0],
				meal_type: "dinner",
			});

			const res = await request(app).get("/api/recipe/recommendation");
			expect(res.status).toBe(200);
			expect(res.body).not.toBeNull();
			expect(res.body.menu_id).toBe(menuRows[0].id);
			expect(res.body.menu_name).toBe("Old Menu");
		});

		it("一度も食べていないメニューがある場合、おすすめを返す", async () => {
			// 履歴のないメニューを作成
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Never Eaten" }])
				.returning();

			const res = await request(app).get("/api/recipe/recommendation");
			expect(res.status).toBe(200);
			expect(res.body).not.toBeNull();
			expect(res.body.menu_id).toBe(menuRows[0].id);
			expect(res.body.last_ate_date).toBeNull();
		});
	});
});
