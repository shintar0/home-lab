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
	deleteMonthlyMemo,
	getMonthlyMemoById,
	getMonthlyMemos,
	upsertMonthlyMemo,
} from "./monthly-memos.service.js";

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
			const result = await getMonthlyMemos(2024, 1, 2024, 12, db);
			expect(result).toEqual([]);
		});

		it("複数の月間メモを正しく取得できる", async () => {
			await db.insert(monthlyMemos).values([
				{ year: 2024, month: 1, memo: "January memo" },
				{ year: 2024, month: 2, memo: "February memo" },
			]);
			const result = await getMonthlyMemos(2024, 1, 2024, 12, db);
			expect(result.length).toBe(2);
		});

		it("指定した期間の月間メモを正しく取得できる", async () => {
			await db.insert(monthlyMemos).values([
				{ year: 2024, month: 1, memo: "January memo" },
				{ year: 2024, month: 2, memo: "February memo" },
				{ year: 2024, month: 3, memo: "March memo" },
			]);
			const result = await getMonthlyMemos(2024, 1, 2024, 2, db);
			expect(result.length).toBe(2);
			expect(result[0].month).toBe(1);
			expect(result[1].month).toBe(2);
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

	describe("upsertMonthlyMemo", () => {
		it("新しい月間メモを正しく作成できる", async () => {
			const result = await upsertMonthlyMemo(
				{ year: 2024, month: 1, memo: "January memo" },
				db,
			);
			expect(result.memo).toEqual("January memo");
		});

		it("同じyear+monthの月間メモを更新できる", async () => {
			// 最初に作成
			await upsertMonthlyMemo(
				{ year: 2024, month: 1, memo: "January memo" },
				db,
			);

			// 同じyear+monthで更新
			const result = await upsertMonthlyMemo(
				{ year: 2024, month: 1, memo: "Updated memo" },
				db,
			);
			expect(result.memo).toEqual("Updated memo");

			// 1件のみ存在することを確認
			const all = await getMonthlyMemos(2024, 1, 2024, 12, db);
			expect(all.length).toBe(1);
		});
	});

	describe("deleteMonthlyMemo", () => {
		it("既存の月間メモを正しく削除できる", async () => {
			const rows = await db
				.insert(monthlyMemos)
				.values({ year: 2024, month: 1, memo: "January memo" })
				.returning();
			await deleteMonthlyMemo(rows[0].id, db);
			const result = await getMonthlyMemos(2024, 1, 2024, 12, db);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteMonthlyMemo(999, db)).rejects.toThrow(
				"Monthly memo with ID 999 not found.",
			);
		});
	});
});
