import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, menus, stores } from "../../db/schema/recipe.js";
import { db } from "../db.js";
import {
	createRecipeHistory,
	deleteRecipeHistory,
	getRecipeHistories,
	getRecipeHistoryById,
	updateRecipeHistory,
} from "./recipe.histories.service.js";

describe("recipe.histories.service", () => {
	beforeEach(async () => {
		// 各テスト前にテーブルをクリアする（外部キー制約の順序に注意）
		await db.delete(histories);
		await db.delete(stores);
		await db.delete(menus);
	});
	describe("getRecipeHistories", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			console.log("DB URL:", process.env.POSTGRES_DB);

			const result = await getRecipeHistories(
				new Date("2024-01-01"),
				new Date("2024-12-31"),
				db,
			);
			expect(result).toEqual([]);
		});

		it("複数のレシピ履歴を正しく取得できる", async () => {
			const menuData = { name: "Menu 1" };
			const menuRows = await db.insert(menus).values([menuData]).returning();
			const storeData = { name: "Store 1" };
			const storeRows = await db.insert(stores).values([storeData]).returning();
			// 最低限（NotNull）のデータと、Fullのデータの2件
			const historiesData = [
				{ menu_id: menuRows[0].id, ate_at: new Date("2024-06-01") },
				{
					menu_id: menuRows[0].id,
					store_id: storeRows[0].id,
					ate_at: new Date("2024-06-15"),
					note: "Had a great meal",
				},
			];
			await db.insert(histories).values(historiesData).returning();
			const result = await getRecipeHistories(
				new Date("2024-06-01"),
				new Date("2024-06-30"),
				db,
			);
			expect(result.length).toBe(2);
		});
	});

	describe("getRecipeHistoryById", () => {
		it("指定したIDのレシピ履歴を正しく取得できる", async () => {
			const mockMenuData = {
				name: "Menu 1",
			};
			const menuRows = await db
				.insert(menus)
				.values([mockMenuData])
				.returning();
			const mockHistoryData = {
				menu_id: menuRows[0].id,
				ate_at: new Date("2024-06-01"),
				note: "Test note",
			};
			const historyRows = await db
				.insert(histories)
				.values([mockHistoryData])
				.returning();
			const result = await getRecipeHistoryById(historyRows[0].id, db);
			expect(result.menu_id).toEqual(menuRows[0].id);
			expect(result.ate_at.toISOString()).toEqual(
				mockHistoryData.ate_at.toISOString(),
			);
			expect(result.note).toEqual(mockHistoryData.note);
		});
	});

	describe("updateRecipeHistory", () => {
		it("指定したIDのレシピ履歴を正しく更新できる", async () => {
			const mockMenuData = {
				name: "Menu 1",
			};
			const menuRows = await db
				.insert(menus)
				.values([mockMenuData])
				.returning();
			const oldHistoryData = {
				menu_id: menuRows[0].id,
				note: "Old History",
				ate_at: new Date("2024-06-01"),
			};
			const historyRows = await db
				.insert(histories)
				.values([oldHistoryData])
				.returning();
			const newData = {
				menu_id: menuRows[0].id,
				store_id: null,
				note: "Updated History",
				ate_at: new Date("2024-06-02"),
			};
			const result = await updateRecipeHistory(historyRows[0].id, newData, db);
			expect(result.note).toEqual(newData.note);
			expect(result.ate_at.toISOString()).toEqual(newData.ate_at.toISOString());
		});
		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			const newData = {
				menu_id: 999,
				store_id: null,
				note: "Updated History",
				ate_at: new Date("2024-06-02"),
			};
			await expect(updateRecipeHistory(999, newData, db)).rejects.toThrow(
				"Recipe history with ID 999 not found.",
			);
		});
	});

	describe("createRecipeHistory", () => {
		it("新しいレシピ履歴を正しく作成できる", async () => {
			const newMenu = {
				name: "New Menu",
			};
			const rows = await db.insert(menus).values([newMenu]).returning();
			const newHistory = {
				menu_id: rows[0].id,
				store_id: null,
				note: "New History",
				ate_at: new Date("2024-06-10"),
			};
			const result = await createRecipeHistory(newHistory, db);
			expect(result.menu_id).toEqual(newHistory.menu_id);
			expect(result.store_id).toEqual(newHistory.store_id);
			expect(result.note).toEqual(newHistory.note);
			expect(result.ate_at.toISOString()).toEqual(
				newHistory.ate_at.toISOString(),
			);
		});
	});

	describe("deleteRecipeHistory", () => {
		it("指定したIDのレシピ履歴を正しく削除できる", async () => {
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Menu 1" }])
				.returning();
			const historyRows = await db
				.insert(histories)
				.values([
					{
						menu_id: menuRows[0].id,
						store_id: null,
						note: "History to delete",
						ate_at: new Date("2024-06-01"),
					},
				])
				.returning();

			await deleteRecipeHistory(historyRows[0].id, db);
			const result = await db
				.select()
				.from(histories)
				.where(sql`${histories.id} = ${historyRows[0].id}`);
			expect(result.length).toBe(0);
		});
		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRecipeHistory(999, db)).rejects.toThrow(
				"Recipe history with ID 999 not found.",
			);
		});
	});
});
