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
	createCategoryGroup,
	deleteCategoryGroup,
	getCategoryGroupById,
	getCategoryGroups,
	updateCategoryGroup,
} from "./category-groups.service.js";

describe("money.category-groups.service", () => {
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);
	});

	describe("getCategoryGroups", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getCategoryGroups(db);
			expect(result).toEqual([]);
		});

		it("複数のカテゴリグループをweight順に正しく取得できる", async () => {
			await db.insert(categoryGroups).values([
				{
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					weight: 2,
				},
				{
					name: "Salary",
					type: "income",
					color: "#33FF57",
					material_icon_name: "work",
					weight: 1,
				},
			]);
			const result = await getCategoryGroups(db);
			expect(result.length).toBe(2);
			expect(result[0].name).toBe("Food");
			expect(result[1].name).toBe("Salary");
		});
	});

	describe("getCategoryGroupById", () => {
		it("指定したIDのカテゴリグループを正しく取得できる", async () => {
			const rows = await db
				.insert(categoryGroups)
				.values({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
				})
				.returning();
			const result = await getCategoryGroupById(rows[0].id, db);
			expect(result.name).toEqual("Food");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getCategoryGroupById(999, db)).rejects.toThrow(
				"Category group with ID 999 not found.",
			);
		});
	});

	describe("createCategoryGroup", () => {
		it("新しいカテゴリグループを正しく作成できる", async () => {
			const result = await createCategoryGroup(
				{
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					enabled: 1,
					weight: 1,
				},
				db,
			);
			expect(result.name).toEqual("Food");
		});
	});

	describe("updateCategoryGroup", () => {
		it("既存のカテゴリグループを正しく更新できる", async () => {
			const rows = await db
				.insert(categoryGroups)
				.values({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
				})
				.returning();
			const result = await updateCategoryGroup(
				rows[0].id,
				{
					name: "Updated Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					enabled: 1,
					weight: 1,
				},
				db,
			);
			expect(result.name).toEqual("Updated Food");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateCategoryGroup(
					999,
					{
						name: "Food",
						type: "expense",
						color: "#FF5733",
						material_icon_name: "restaurant",
						enabled: 1,
						weight: 1,
					},
					db,
				),
			).rejects.toThrow("Category group with ID 999 not found.");
		});
	});

	describe("deleteCategoryGroup", () => {
		it("既存のカテゴリグループを正しく削除できる", async () => {
			const rows = await db
				.insert(categoryGroups)
				.values({
					name: "Food",
					type: "expense",
					color: "#FF5733",
					material_icon_name: "restaurant",
					weight: 1,
				})
				.returning();
			await deleteCategoryGroup(rows[0].id, db);
			const result = await getCategoryGroups(db);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteCategoryGroup(999, db)).rejects.toThrow(
				"Category group with ID 999 not found.",
			);
		});
	});
});
