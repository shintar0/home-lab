import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, stores } from "../../db/schema/recipe.js";
import { db } from "../db.js";
import {
	createRecipeStore,
	deleteRecipeStore,
	getRecipeStoreById,
	getRecipeStores,
	updateRecipeStore,
} from "./recipe.stores.service.js";

describe("recipe.stores.service", () => {
	beforeEach(async () => {
		// 各テスト前にテーブルをクリアする（外部キー制約の順序に注意）
		await db.delete(histories);
		await db.delete(stores);
	});

	describe("getRecipeStores", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getRecipeStores(db);
			expect(result).toEqual([]);
		});

		it("複数の店舗を正しく取得できる", async () => {
			const mockData = [{ name: "Store 1" }, { name: "Store 2" }];
			await db.insert(stores).values(mockData).returning();
			const result = await getRecipeStores(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getRecipeStoreById", () => {
		it("指定したIDの店舗を正しく取得できる", async () => {
			const mockData = {
				name: "Store 1",
				address: "Tokyo",
				latitude: 35.6762,
				longitude: 139.6503,
			};
			const rows = await db.insert(stores).values([mockData]).returning();
			const result = await getRecipeStoreById(rows[0].id, db);
			expect(result.name).toEqual(mockData.name);
			expect(result.address).toEqual(mockData.address);
			expect(result.latitude).toEqual(mockData.latitude);
			expect(result.longitude).toEqual(mockData.longitude);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getRecipeStoreById(999, db)).rejects.toThrow(
				"Recipe store with ID 999 not found.",
			);
		});
	});

	describe("createRecipeStore", () => {
		it("新しい店舗を正しく作成できる（全フィールド）", async () => {
			const result = await createRecipeStore(
				{
					name: "New Store",
					address: "Osaka",
					latitude: 34.6937,
					longitude: 135.5023,
				},
				db,
			);
			expect(result.name).toEqual("New Store");
			expect(result.address).toEqual("Osaka");
			expect(result.latitude).toEqual(34.6937);
			expect(result.longitude).toEqual(135.5023);
		});

		it("新しい店舗を正しく作成できる（最低限のフィールド）", async () => {
			const result = await createRecipeStore(
				{
					name: "Minimal Store",
					address: null,
					latitude: null,
					longitude: null,
				},
				db,
			);
			expect(result.name).toEqual("Minimal Store");
			expect(result.address).toBeNull();
			expect(result.latitude).toBeNull();
			expect(result.longitude).toBeNull();
		});
	});

	describe("updateRecipeStore", () => {
		it("既存の店舗を正しく更新できる", async () => {
			const mockData = { name: "Old Store" };
			const rows = await db.insert(stores).values([mockData]).returning();
			const result = await updateRecipeStore(
				rows[0].id,
				{
					name: "Updated Store",
					address: "Kyoto",
					latitude: 35.0116,
					longitude: 135.7681,
				},
				db,
			);

			expect(result.name).toEqual("Updated Store");
			expect(result.address).toEqual("Kyoto");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateRecipeStore(
					999,
					{
						name: "Non-existent Store",
						address: null,
						latitude: null,
						longitude: null,
					},
					db,
				),
			).rejects.toThrow("Recipe store with ID 999 not found.");
		});
	});

	describe("deleteRecipeStore", () => {
		it("指定したIDの店舗を正しく削除できる", async () => {
			const rows = await db
				.insert(stores)
				.values([{ name: "Store to Delete" }])
				.returning();

			await deleteRecipeStore(rows[0].id, db);
			const result = await db
				.select()
				.from(stores)
				.where(sql`${stores.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRecipeStore(999, db)).rejects.toThrow(
				"Recipe store with ID 999 not found.",
			);
		});
	});
});
