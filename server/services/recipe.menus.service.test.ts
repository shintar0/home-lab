import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { histories, menus, stores } from "../../db/schema/recipe.js";
import { db } from "../db.js";
import {
	createRecipeMenu,
	deleteRecipeMenu,
	getRecipeMenuById,
	getRecipeMenus,
	updateRecipeMenu,
} from "./recipe.menus.service.js";

describe("recipe.menus.service", () => {
	beforeEach(async () => {
		// 各テスト前にテーブルをクリアする（外部キー制約の順序に注意）
		await db.delete(histories);
		await db.delete(stores);
		await db.delete(menus);
	});

	describe("getRecipeMenus", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getRecipeMenus(db);
			expect(result).toEqual([]);
		});

		it("複数のレシピメニューを正しく取得できる", async () => {
			const mockData = [{ name: "Menu 1" }, { name: "Menu 2" }];
			await db.insert(menus).values(mockData).returning();
			const result = await getRecipeMenus(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getRecipeMenuById", () => {
		it("指定したIDのレシピメニューを正しく取得できる", async () => {
			const mockData = { name: "Menu 1" };
			const rows = await db.insert(menus).values([mockData]).returning();
			const result = await getRecipeMenuById(rows[0].id, db);
			expect(result.name).toEqual(mockData.name);
		});
	});

	describe("getRecipeMenuById", () => {
		it("指定したIDのレシピメニューを正しく取得できる", async () => {
			const mockData = { name: "Menu 1" };
			const rows = await db.insert(menus).values([mockData]).returning();
			const result = await getRecipeMenuById(rows[0].id, db);
			expect(result.name).toEqual(mockData.name);
		});
	});

	describe("getRecipeMenuById", () => {
		it("指定したIDのレシピメニューを正しく取得できる", async () => {
			const mockData = { name: "Menu 1" };
			const rows = await db.insert(menus).values([mockData]).returning();
			const result = await getRecipeMenuById(rows[0].id, db);
			expect(result.name).toEqual(mockData.name);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getRecipeMenuById(999, db)).rejects.toThrow(
				"Recipe menu with ID 999 not found.",
			);
		});
	});

	describe("createRecipeMenu", () => {
		it("新しいレシピメニューを正しく作成できる", async () => {
			const result = await createRecipeMenu({ name: "New Menu" }, db);
			expect(result.name).toEqual("New Menu");
		});
	});

	describe("updateRecipeMenu", () => {
		it("既存のレシピメニューを正しく更新できる", async () => {
			const mockData = { name: "Old Menu" };
			const rows = await db.insert(menus).values([mockData]).returning();
			const result = await updateRecipeMenu(
				rows[0].id,
				{
					name: "Updated Menu",
				},
				db,
			);

			expect(result.name).toEqual("Updated Menu");
		});
		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateRecipeMenu(
					999,
					{
						name: "Non-existent Menu",
					},
					db,
				),
			).rejects.toThrow("Recipe menu with ID 999 not found.");
		});
	});

	describe("deleteRecipeMenu", () => {
		it("指定したIDのレシピメニューを正しく削除できる", async () => {
			const rows = await db
				.insert(menus)
				.values([{ name: "Menu to Delete" }])
				.returning();

			await deleteRecipeMenu(rows[0].id, db);
			const result = await db
				.select()
				.from(menus)
				.where(sql`${menus.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});
		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRecipeMenu(999, db)).rejects.toThrow(
				"Recipe menu with ID 999 not found.",
			);
		});
	});
});
