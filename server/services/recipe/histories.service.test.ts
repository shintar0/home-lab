import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, menus, stores } from "../../../db/schema/recipe.js";
import { db } from "../../db.js";
import {
	createRecipeHistory,
	deleteRecipeHistory,
	getRecipeHistories,
	getRecipeHistoryById,
	updateRecipeHistory,
} from "./histories.service.js";

describe("recipe.histories.service", () => {
	beforeEach(async () => {
		// 各テスト前にテーブルをクリアする（外部キー制約の順序に注意）
		await db.delete(histories);
		await db.delete(stores);
		await db.delete(menus);
	});
	describe("getRecipeHistories", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getRecipeHistories("2024-01-01", "2024-12-31", db);
			expect(result).toEqual([]);
		});

		it("複数のレシピ履歴を正しく取得できる", async () => {
			const menuData = { name: "Menu 1" };
			const menuRows = await db.insert(menus).values([menuData]).returning();
			const storeData = { name: "Store 1" };
			const storeRows = await db.insert(stores).values([storeData]).returning();
			// 最低限（NotNull）のデータと、Fullのデータの2件
			const historiesData = [
				{
					menu_id: menuRows[0].id,
					ate_date: "2024-06-01",
					meal_type: "lunch",
				},
				{
					menu_id: menuRows[0].id,
					store_id: storeRows[0].id,
					ate_date: "2024-06-15",
					meal_type: "dinner",
					note: "Had a great meal",
				},
			];
			await db.insert(histories).values(historiesData).returning();
			const result = await getRecipeHistories("2024-06-01", "2024-06-30", db);
			expect(result.length).toBe(2);
		});

		it("期間フィルタリングが正しく機能する", async () => {
			const menuData = { name: "Menu 1" };
			const menuRows = await db.insert(menus).values([menuData]).returning();
			const historiesData = [
				{
					menu_id: menuRows[0].id,
					ate_date: "2024-06-01",
					meal_type: "lunch",
				},
				{
					menu_id: menuRows[0].id,
					ate_date: "2024-07-01",
					meal_type: "dinner",
				},
			];
			await db.insert(histories).values(historiesData).returning();
			const result = await getRecipeHistories("2024-06-01", "2024-06-30", db);
			expect(result.length).toBe(1);
			expect(result[0].ate_date).toBe("2024-06-01");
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
				ate_date: "2024-06-01",
				meal_type: "lunch",
				note: "Test note",
			};
			const historyRows = await db
				.insert(histories)
				.values([mockHistoryData])
				.returning();
			const result = await getRecipeHistoryById(historyRows[0].id, db);
			expect(result.menu_id).toEqual(menuRows[0].id);
			expect(result.ate_date).toEqual(mockHistoryData.ate_date);
			expect(result.meal_type).toEqual(mockHistoryData.meal_type);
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
				ate_date: "2024-06-01",
				meal_type: "lunch",
			};
			const historyRows = await db
				.insert(histories)
				.values([oldHistoryData])
				.returning();
			const newData = {
				menu_id: menuRows[0].id,
				store_id: null,
				note: "Updated History",
				ate_date: "2024-06-02",
				meal_type: "dinner",
			};
			const result = await updateRecipeHistory(historyRows[0].id, newData, db);
			expect(result.note).toEqual(newData.note);
			expect(result.ate_date).toEqual(newData.ate_date);
			expect(result.meal_type).toEqual(newData.meal_type);
		});
		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			const newData = {
				menu_id: 999,
				store_id: null,
				note: "Updated History",
				ate_date: "2024-06-02",
				meal_type: "dinner",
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
				ate_date: "2024-06-10",
				meal_type: "lunch",
			};
			const result = await createRecipeHistory(newHistory, db);
			expect(result.menu_id).toEqual(newHistory.menu_id);
			expect(result.store_id).toEqual(newHistory.store_id);
			expect(result.note).toEqual(newHistory.note);
			expect(result.ate_date).toEqual(newHistory.ate_date);
			expect(result.meal_type).toEqual(newHistory.meal_type);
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
						ate_date: "2024-06-01",
						meal_type: "lunch",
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
