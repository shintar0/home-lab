import { beforeEach, describe, expect, it } from "vitest";
import { standardGrowthData } from "../../../db/schema/growth.js";
import { db } from "../../db.js";
import { getStandardGrowthData } from "./standard-growth-data.service.js";

describe("growth.standardGrowthData.service", () => {
	beforeEach(async () => {
		await db.delete(standardGrowthData);

		// male・female それぞれ 3ヶ月分のテストデータを挿入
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

	describe("getStandardGrowthData", () => {
		it("sexを指定しない場合、全データを取得できる", async () => {
			const result = await getStandardGrowthData(undefined, db);
			expect(result.length).toBe(4);
		});

		it("sex=maleで男性のみ取得できる", async () => {
			const result = await getStandardGrowthData("male", db);
			expect(result.length).toBe(2);
			expect(result.every((r) => r.sex === "male")).toBe(true);
		});

		it("sex=femaleで女性のみ取得できる", async () => {
			const result = await getStandardGrowthData("female", db);
			expect(result.length).toBe(2);
			expect(result.every((r) => r.sex === "female")).toBe(true);
		});

		it("age_months昇順で返される", async () => {
			const result = await getStandardGrowthData("male", db);
			const months = result.map((r) => r.age_months);
			expect(months).toEqual([...months].sort((a, b) => a - b));
		});

		it("返却データに正しい値が含まれる", async () => {
			const result = await getStandardGrowthData("male", db);
			const row = result.find((r) => r.age_months === 0);
			expect(row?.height_mean).toBe(49.0);
			expect(row?.height_sd).toBe(2.1);
			expect(row?.weight_mean).toBe(3.0);
			expect(row?.weight_sd).toBe(0.4);
		});

		it("データがない場合は空配列を返す", async () => {
			await db.delete(standardGrowthData);
			const result = await getStandardGrowthData(undefined, db);
			expect(result).toEqual([]);
		});
	});
});
