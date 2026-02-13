import { beforeEach, describe, expect, it } from "vitest";
import {
	assets,
	categories,
	categoryGroups,
	monthlyMemos,
	records,
} from "../../../db/schema/money.js";
import { db } from "../../db.js";
import {
	createAsset,
	deleteAsset,
	getAssetById,
	getAssets,
	updateAsset,
} from "./assets.service.js";

describe("money.assets.service", () => {
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);
	});

	describe("getAssets", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getAssets(db);
			expect(result).toEqual([]);
		});

		it("複数の資産を正しく取得できる", async () => {
			await db.insert(assets).values([
				{ year: 2024, month: 1, cash: 100000, investment: 50000, points: 1000 },
				{ year: 2024, month: 2, cash: 110000, investment: 55000, points: 1200 },
			]);
			const result = await getAssets(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getAssetById", () => {
		it("指定したIDの資産を正しく取得できる", async () => {
			const rows = await db
				.insert(assets)
				.values({
					year: 2024,
					month: 1,
					cash: 100000,
					investment: 50000,
					points: 1000,
				})
				.returning();
			const result = await getAssetById(rows[0].id, db);
			expect(result.cash).toEqual(100000);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getAssetById(999, db)).rejects.toThrow(
				"Asset with ID 999 not found.",
			);
		});
	});

	describe("createAsset", () => {
		it("新しい資産を正しく作成できる", async () => {
			const result = await createAsset(
				{
					year: 2024,
					month: 1,
					cash: 100000,
					investment: 50000,
					points: 1000,
				},
				db,
			);
			expect(result.cash).toEqual(100000);
		});
	});

	describe("updateAsset", () => {
		it("既存の資産を正しく更新できる", async () => {
			const rows = await db
				.insert(assets)
				.values({
					year: 2024,
					month: 1,
					cash: 100000,
					investment: 50000,
					points: 1000,
				})
				.returning();
			const result = await updateAsset(
				rows[0].id,
				{
					year: 2024,
					month: 1,
					cash: 200000,
					investment: 60000,
					points: 1500,
				},
				db,
			);
			expect(result.cash).toEqual(200000);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateAsset(
					999,
					{
						year: 2024,
						month: 1,
						cash: 100000,
						investment: 50000,
						points: 1000,
					},
					db,
				),
			).rejects.toThrow("Asset with ID 999 not found.");
		});
	});

	describe("deleteAsset", () => {
		it("既存の資産を正しく削除できる", async () => {
			const rows = await db
				.insert(assets)
				.values({
					year: 2024,
					month: 1,
					cash: 100000,
					investment: 50000,
					points: 1000,
				})
				.returning();
			await deleteAsset(rows[0].id, db);
			const result = await getAssets(db);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteAsset(999, db)).rejects.toThrow(
				"Asset with ID 999 not found.",
			);
		});
	});
});
