import { beforeEach, describe, expect, it } from "vitest";
import {
	assets,
	categories,
	categoryGroups,
	itemCategories,
	monthlyMemos,
	records,
} from "../../../db/schema/money.js";
import { db } from "../../db.js";
import {
	deleteItemCategory,
	getItemCategories,
	getItemCategoryById,
	upsertItemCategory,
} from "./item-categories.service.js";

describe("money.item-categories.service", () => {
	let testGroupId: number;
	let testCategoryId: number;
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(itemCategories);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);
		const categoryGroupRows = await db
			.insert(categoryGroups)
			.values({
				name: "Food",
				type: "expense",
				color: "#FF5733",
				material_icon_name: "restaurant",
			})
			.returning();
		testGroupId = categoryGroupRows[0].id;
		const categoryRows = await db
			.insert(categories)
			.values({
				name: "Groceries",
				group_id: testGroupId,
			})
			.returning();
		testCategoryId = categoryRows[0].id;
	});

	describe("getItemCategories", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getItemCategories(
				{ search: null, category_id: null, limit: null },
				db,
			);
			expect(result).toEqual([]);
		});

		it("複数の品目カテゴリを正しく取得できる", async () => {
			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Dining Out", category_id: testCategoryId },
			]);
			const result = await getItemCategories(
				{ search: null, category_id: null, limit: null },
				db,
			);
			expect(result.length).toBe(2);
		});

		it("名前での部分一致検索が正しく機能する", async () => {
			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Dining Out", category_id: testCategoryId },
			]);
			const result = await getItemCategories(
				{ search: "ries", category_id: null, limit: null },
				db,
			);
			expect(result.length).toBe(1);
			expect(result[0].name).toBe("Groceries");
		});

		it("カテゴリIDでの絞り込みが正しく機能する", async () => {
			const otherCategoryRows = await db
				.insert(categories)
				.values({ name: "Transport", group_id: testGroupId })
				.returning();
			const otherCategoryId = otherCategoryRows[0].id;

			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Bus Fare", category_id: otherCategoryId },
			]);
			const result = await getItemCategories(
				{ search: null, category_id: testCategoryId, limit: null },
				db,
			);
			expect(result.length).toBe(1);
			expect(result[0].name).toBe("Groceries");
		});

		it("上限件数の指定が正しく機能する", async () => {
			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Dining Out", category_id: testCategoryId },
			]);
			const result = await getItemCategories(
				{ search: null, category_id: null, limit: 1 },
				db,
			);
			expect(result.length).toBe(1);
		});

		it("複数の条件を組み合わせた絞り込みが正しく機能する", async () => {
			const otherCategoryRows = await db
				.insert(categories)
				.values({ name: "Transport", group_id: testGroupId })
				.returning();
			const otherCategoryId = otherCategoryRows[0].id;

			await db.insert(itemCategories).values([
				{ name: "Groceries", category_id: testCategoryId },
				{ name: "Bus Fare", category_id: otherCategoryId },
			]);
			const result = await getItemCategories(
				{ search: "Bus", category_id: otherCategoryId, limit: null },
				db,
			);
			expect(result.length).toBe(1);
			expect(result[0].name).toBe("Bus Fare");
		});
	});

	describe("getItemCategoryById", () => {
		it("指定したIDの品目カテゴリを正しく取得できる", async () => {
			const newItem = { name: "Groceries", category_id: testCategoryId };
			const rows = await db.insert(itemCategories).values(newItem).returning();
			const result = await getItemCategoryById(rows[0].id, db);
			expect(result.name).toBe("Groceries");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getItemCategoryById(999, db)).rejects.toThrow(
				"Item category with ID 999 not found.",
			);
		});
	});

	describe("upsertItemCategory", () => {
		it("新しい品目カテゴリを正しく作成できる", async () => {
			const newItem = { name: "Dining Out", category_id: testCategoryId };
			const result = await upsertItemCategory(null, newItem, db);
			expect(result.name).toBe("Dining Out");
			expect(result.category_id).toBe(testCategoryId);
		});

		it("既存の品目カテゴリを正しく更新できる", async () => {
			const newItem = { name: "Dining Out", category_id: testCategoryId };
			const rows = await db.insert(itemCategories).values(newItem).returning();
			const updatedItemData = {
				name: "Dining In",
				category_id: testCategoryId,
			};
			const result = await upsertItemCategory(rows[0].id, updatedItemData, db);
			expect(result.name).toBe("Dining In");
			expect(result.category_id).toBe(testCategoryId);
		});
	});

	describe("deleteItemCategory", () => {
		it("指定したIDの品目カテゴリを正しく削除できる", async () => {
			const newItem = { name: "Dining Out", category_id: testCategoryId };
			const rows = await db.insert(itemCategories).values(newItem).returning();
			await deleteItemCategory(rows[0].id, db);
			await expect(getItemCategoryById(rows[0].id, db)).rejects.toThrow(
				`Item category with ID ${rows[0].id} not found.`,
			);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteItemCategory(999, db)).rejects.toThrow(
				"Item category with ID 999 not found.",
			);
		});
	});
});
