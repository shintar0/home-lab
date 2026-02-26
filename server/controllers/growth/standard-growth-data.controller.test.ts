import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { standardGrowthData } from "../../../db/schema/growth.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import { getStandardGrowthDataController } from "./standard-growth-data.controller.js";

// Controller のみ登録した Express アプリ
const app = express();
app.use(express.json());
app.get(
	"/api/growth/standard-growth-data",
	asyncHandler(getStandardGrowthDataController),
);
app.use(errorHandler);

describe("growth.standardGrowthData.controller", () => {
	beforeEach(async () => {
		await db.delete(standardGrowthData);

		// male・female それぞれ 2ヶ月分のテストデータを挿入
		await db.insert(standardGrowthData).values([
			{
				sex: "male",
				age_months: 0,
				height_mean: 49.0,
				height_sd: 2.1,
				weight_mean: 3.0,
				weight_sd: 0.4,
			},
			{
				sex: "male",
				age_months: 1,
				height_mean: 53.5,
				height_sd: 2.2,
				weight_mean: 4.3,
				weight_sd: 0.6,
			},
			{
				sex: "female",
				age_months: 0,
				height_mean: 48.4,
				height_sd: 2.1,
				weight_mean: 3.0,
				weight_sd: 0.4,
			},
			{
				sex: "female",
				age_months: 1,
				height_mean: 52.6,
				height_sd: 2.1,
				weight_mean: 4.1,
				weight_sd: 0.5,
			},
		]);
	});

	describe("GET /api/growth/standard-growth-data", () => {
		it("クエリなしで全データを返す", async () => {
			const res = await request(app).get("/api/growth/standard-growth-data");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(4);
		});

		it("sex=maleで男性データのみ返す", async () => {
			const res = await request(app).get(
				"/api/growth/standard-growth-data?sex=male",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body.every((r: { sex: string }) => r.sex === "male")).toBe(
				true,
			);
		});

		it("sex=femaleで女性データのみ返す", async () => {
			const res = await request(app).get(
				"/api/growth/standard-growth-data?sex=female",
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body.every((r: { sex: string }) => r.sex === "female")).toBe(
				true,
			);
		});

		it("不正なsex → 400", async () => {
			const res = await request(app).get(
				"/api/growth/standard-growth-data?sex=invalid",
			);
			expect(res.status).toBe(400);
		});

		it("データがない場合は空配列を返す", async () => {
			await db.delete(standardGrowthData);
			const res = await request(app).get("/api/growth/standard-growth-data");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});
	});
});
