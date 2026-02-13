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
	createMonthlyMemo,
	deleteMonthlyMemo,
	getMonthlyMemoById,
	getMonthlyMemos,
	updateMonthlyMemo,
} from "./money.monthly-memos.service.js";

describe("money.monthly-memos.service", () => {
	beforeEach(async () => {
		await db.delete(records);
		await db.delete(categories);
		await db.delete(categoryGroups);
		await db.delete(monthlyMemos);
		await db.delete(assets);
	});

	describe("getMonthlyMemos", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getMonthlyMemos(db);
			expect(result).toEqual([]);
		});

		it("複数の月間メモを正しく取得できる", async () => {
			await db.insert(monthlyMemos).values([
				{ year: 2024, month: 1, memo: "January memo" },
				{ year: 2024, month: 2, memo: "February memo" },
			]);
			const result = await getMonthlyMemos(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getMonthlyMemoById", () => {
		it("指定したIDの月間メモを正しく取得できる", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();
			const result = await getMonthlyMemoById(rows[0].id, db);
			expect(result.memo).toEqual("January memo");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getMonthlyMemoById(999, db)).rejects.toThrow(
				"Monthly memo with ID 999 not found.",
			);
		});
	});

	describe("createMonthlyMemo", () => {
		it("新しい月間メモを正しく作成できる", async () => {
			const result = await createMonthlyMemo(
				{ year: 2024, month: 1, memo: "January memo" },
				db,
			);
			expect(result.memo).toEqual("January memo");
		});
	});

	describe("updateMonthlyMemo", () => {
		it("既存の月間メモを正しく更新できる", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();
			const result = await updateMonthlyMemo(
				rows[0].id,
				{ year: 2024, month: 1, memo: "Updated memo" },
				db,
			);
			expect(result.memo).toEqual("Updated memo");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateMonthlyMemo(999, { year: 2024, month: 1, memo: "memo" }, db),
			).rejects.toThrow("Monthly memo with ID 999 not found.");
		});
	});

	describe("deleteMonthlyMemo", () => {
		it("既存の月間メモを正しく削除できる", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();
			await deleteMonthlyMemo(rows[0].id, db);
			const result = await getMonthlyMemos(db);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteMonthlyMemo(999, db)).rejects.toThrow(
				"Monthly memo with ID 999 not found.",
			);
		});
	});
});
