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
	deleteRecord,
	getRecordById,
	getRecords,
	upsertRecord,
} from "./records.service.js";

describe("money.records.service", () => {
	let testCategoryId: number;

	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);

		const groupRows = await db
			.insert(categoryGroups)
			.values({
				name: "Food",
				type: "expense",
				color: "#FF5733",
				material_icon_name: "restaurant",
			})
			.returning();

		const categoryRows = await db
			.insert(categories)
			.values({ name: "Lunch", group_id: groupRows[0].id })
			.returning();
		testCategoryId = categoryRows[0].id;
	});

	describe("getRecords", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getRecords(2024, 1, 2024, 12, db);
			expect(result).toEqual([]);
		});

		it("複数のレコードを正しく取得できる", async () => {
			await db.insert(records).values([
				{
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
				},
				{
					category_id: testCategoryId,
					amount: 2000,
					year: 2024,
					month: 1,
				},
			]);
			const result = await getRecords(2024, 1, 2024, 12, db);
			expect(result.length).toBe(2);
		});

		it("指定した期間のレコードを正しく取得できる", async () => {
			await db.insert(records).values([
				{
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
				},
				{
					category_id: testCategoryId,
					amount: 2000,
					year: 2024,
					month: 2,
				},
				{
					category_id: testCategoryId,
					amount: 3000,
					year: 2024,
					month: 3,
				},
			]);
			const result = await getRecords(2024, 1, 2024, 2, db);
			expect(result.length).toBe(2);
			expect(result[0].month).toBe(1);
			expect(result[1].month).toBe(2);
		});
	});

	describe("getRecordById", () => {
		it("指定したIDのレコードを正しく取得できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
				})
				.returning();
			const result = await getRecordById(rows[0].id, db);
			expect(result.amount).toEqual(1000);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getRecordById(999, db)).rejects.toThrow(
				"Record with ID 999 not found.",
			);
		});
	});

	describe("upsertRecord", () => {
		it("新しいレコードを正しく作成できる", async () => {
			const result = await upsertRecord(
				{
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
				},
				db,
			);
			expect(result.amount).toEqual(1000);
		});

		it("同じyear+monthのレコードを更新できる", async () => {
			// 最初に作成
			await upsertRecord(
				{
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
				},
				db,
			);

			// 同じyear+monthで更新
			const result = await upsertRecord(
				{
					category_id: testCategoryId,
					amount: 2000,
					year: 2024,
					month: 1,
				},
				db,
			);
			expect(result.amount).toEqual(2000);

			// 1件のみ存在することを確認
			const all = await getRecords(2024, 1, 2024, 12, db);
			expect(all.length).toBe(1);
		});
	});

	describe("deleteRecord", () => {
		it("既存のレコードを正しく削除できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					year: 2024,
					month: 1,
				})
				.returning();
			await deleteRecord(rows[0].id, db);
			const result = await getRecords(2024, 1, 2024, 12, db);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRecord(999, db)).rejects.toThrow(
				"Record with ID 999 not found.",
			);
		});
	});
});
