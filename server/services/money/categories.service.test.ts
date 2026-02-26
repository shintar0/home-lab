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
	createCategory,
	deleteCategory,
	getCategories,
	getCategoryById,
	updateCategory,
} from "./categories.service.js";

describe("money.categories.service", () => {
	let testGroupId: number;

	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);

		const rows = await db
			.insert(categoryGroups)
			.values({
				name: "Food",
				type: "expense",
				color: "#FF5733",
				material_icon_name: "restaurant",
			})
			.returning();
		testGroupId = rows[0].id;
	});

	describe("getCategories", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getCategories(db);
			expect(result).toEqual([]);
		});

		it("複数のカテゴリをweight順に正しく取得できる", async () => {
			await db.insert(categories).values([
				{ name: "Lunch", group_id: testGroupId, weight: 2 },
				{ name: "Dinner", group_id: testGroupId, weight: 3 },
			]);
			const result = await getCategories(db);
			expect(result.length).toBe(2);
			expect(result[0].name).toBe("Dinner");
			expect(result[1].name).toBe("Lunch");
		});
	});

	describe("getCategoryById", () => {
		it("指定したIDのカテゴリを正しく取得できる", async () => {
			const rows = await db
				.insert(categories)
				.values({ name: "Lunch", group_id: testGroupId, weight: 1 })
				.returning();
			const result = await getCategoryById(rows[0].id, db);
			expect(result.name).toEqual("Lunch");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getCategoryById(999, db)).rejects.toThrow(
				"Category with ID 999 not found.",
			);
		});
	});

	describe("createCategory", () => {
		it("新しいカテゴリを正しく作成できる", async () => {
			const result = await createCategory(
				{ name: "Lunch", group_id: testGroupId, enabled: 1, weight: 1 },
				db,
			);
			expect(result.name).toEqual("Lunch");
		});
	});

	describe("updateCategory", () => {
		it("既存のカテゴリを正しく更新できる", async () => {
			const rows = await db
				.insert(categories)
				.values({ name: "Lunch", group_id: testGroupId, weight: 1 })
				.returning();
			const result = await updateCategory(
				rows[0].id,
				{ name: "Updated Lunch", group_id: testGroupId, enabled: 1, weight: 1 },
				db,
			);
			expect(result.name).toEqual("Updated Lunch");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateCategory(
					999,
					{ name: "Lunch", group_id: testGroupId, enabled: 1, weight: 1 },
					db,
				),
			).rejects.toThrow("Category with ID 999 not found.");
		});
	});

	describe("deleteCategory", () => {
		it("既存のカテゴリを正しく削除できる", async () => {
			const rows = await db
				.insert(categories)
				.values({ name: "Lunch", group_id: testGroupId, weight: 1 })
				.returning();
			await deleteCategory(rows[0].id, db);
			const result = await getCategories(db);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteCategory(999, db)).rejects.toThrow(
				"Category with ID 999 not found.",
			);
		});
	});
});
