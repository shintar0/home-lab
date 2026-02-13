import { beforeEach, describe, expect, it } from "vitest";
import {
	assets,
	categories,
	categoryGroups,
	monthlyMemos,
	records,
} from "../../db/schema/money.js";
import { db } from "../db.js";
import {
	createRecord,
	deleteRecord,
	getRecordById,
	getRecords,
	updateRecord,
} from "./money.records.service.js";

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
			const result = await getRecords(db);
			expect(result).toEqual([]);
		});

		it("複数のレコードを正しく取得できる", async () => {
			await db.insert(records).values([
				{
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				},
				{
					category_id: testCategoryId,
					amount: 2000,
					evented_at: new Date("2024-01-02"),
				},
			]);
			const result = await getRecords(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getRecordById", () => {
		it("指定したIDのレコードを正しく取得できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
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

	describe("createRecord", () => {
		it("新しいレコードを正しく作成できる", async () => {
			const result = await createRecord(
				{
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				},
				db,
			);
			expect(result.amount).toEqual(1000);
		});
	});

	describe("updateRecord", () => {
		it("既存のレコードを正しく更新できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				})
				.returning();
			const result = await updateRecord(
				rows[0].id,
				{
					category_id: testCategoryId,
					amount: 2000,
					evented_at: new Date("2024-01-02"),
				},
				db,
			);
			expect(result.amount).toEqual(2000);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateRecord(
					999,
					{
						category_id: testCategoryId,
						amount: 1000,
						evented_at: new Date("2024-01-01"),
					},
					db,
				),
			).rejects.toThrow("Record with ID 999 not found.");
		});
	});

	describe("deleteRecord", () => {
		it("既存のレコードを正しく削除できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					category_id: testCategoryId,
					amount: 1000,
					evented_at: new Date("2024-01-01"),
				})
				.returning();
			await deleteRecord(rows[0].id, db);
			const result = await getRecords(db);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRecord(999, db)).rejects.toThrow(
				"Record with ID 999 not found.",
			);
		});
	});
});
