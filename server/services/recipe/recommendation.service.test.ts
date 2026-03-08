import { beforeEach, describe, expect, it } from "vitest";
import { histories, menus, stores } from "../../../db/schema/recipe.js";
import { db } from "../../db.js";
import {
	getRandomRecommendation,
	getRandomRecommendations,
} from "./recommendation.service.js";

describe("recipe.recommendation.service", () => {
	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(histories);
		await db.delete(menus);
		await db.delete(stores);
	});

	describe("getRandomRecommendation", () => {
		it("メニューがない場合、nullを返す", async () => {
			const result = await getRandomRecommendation(db);
			expect(result).toBeNull();
		});

		it("すべてのメニューが1ヶ月以内に食べられている場合、nullを返す", async () => {
			// メニューを作成
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Recent Menu" }])
				.returning();

			// 昨日食べた履歴を作成
			const yesterday = new Date();
			yesterday.setDate(yesterday.getDate() - 1);
			await db.insert(histories).values({
				menu_id: menuRows[0].id,
				ate_date: yesterday.toISOString().split("T")[0],
				meal_type: "dinner",
			});

			const result = await getRandomRecommendation(db);
			expect(result).toBeNull();
		});

		it("1ヶ月以上食べていないメニューがある場合、そのメニューを返す", async () => {
			// メニューを作成
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Old Menu" }])
				.returning();

			// 61日前に食べた履歴を作成（月の日数に関係なく確実に60日以上前になる）
			const sixtyOneDaysAgo = new Date();
			sixtyOneDaysAgo.setDate(sixtyOneDaysAgo.getDate() - 61);
			await db.insert(histories).values({
				menu_id: menuRows[0].id,
				ate_date: sixtyOneDaysAgo.toISOString().split("T")[0],
				meal_type: "dinner",
			});

			const result = await getRandomRecommendation(db);
			expect(result).not.toBeNull();
			expect(result?.menu_id).toBe(menuRows[0].id);
			expect(result?.menu_name).toBe("Old Menu");
			expect(result?.days_since_last_ate).toBeGreaterThanOrEqual(60);
		});

		it("一度も食べていないメニューがある場合、そのメニューを返す", async () => {
			// メニューを作成（履歴なし）
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Never Eaten Menu" }])
				.returning();

			const result = await getRandomRecommendation(db);
			expect(result).not.toBeNull();
			expect(result?.menu_id).toBe(menuRows[0].id);
			expect(result?.menu_name).toBe("Never Eaten Menu");
			expect(result?.last_ate_date).toBeNull();
			expect(result?.days_since_last_ate).toBeNull();
		});

		it("複数の候補がある場合、いずれかをランダムに返す", async () => {
			// 2つのメニューを作成（両方とも1ヶ月以上前）
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Old Menu 1" }, { name: "Old Menu 2" }])
				.returning();

			const twoMonthsAgo = new Date();
			twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
			await db.insert(histories).values([
				{
					menu_id: menuRows[0].id,
					ate_date: twoMonthsAgo.toISOString().split("T")[0],
					meal_type: "dinner",
				},
				{
					menu_id: menuRows[1].id,
					ate_date: twoMonthsAgo.toISOString().split("T")[0],
					meal_type: "lunch",
				},
			]);

			const result = await getRandomRecommendation(db);
			expect(result).not.toBeNull();
			expect([menuRows[0].id, menuRows[1].id]).toContain(result?.menu_id);
		});
	});

	describe("getRandomRecommendations", () => {
		it("メニューがない場合、空配列を返す", async () => {
			const result = await getRandomRecommendations(db, 5);
			expect(result).toEqual([]);
		});

		it("すべてのメニューが1ヶ月以内に食べられている場合、空配列を返す", async () => {
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Recent Menu" }])
				.returning();

			const yesterday = new Date();
			yesterday.setDate(yesterday.getDate() - 1);
			await db.insert(histories).values({
				menu_id: menuRows[0].id,
				ate_date: yesterday.toISOString().split("T")[0],
				meal_type: "dinner",
			});

			const result = await getRandomRecommendations(db, 5);
			expect(result).toEqual([]);
		});

		it("候補が count 未満の場合、全件返す", async () => {
			await db.insert(menus).values([{ name: "Menu A" }, { name: "Menu B" }]);

			const result = await getRandomRecommendations(db, 5);
			expect(result).toHaveLength(2);
		});

		it("候補が count 以上の場合、count 件返す", async () => {
			await db
				.insert(menus)
				.values([
					{ name: "Menu 1" },
					{ name: "Menu 2" },
					{ name: "Menu 3" },
					{ name: "Menu 4" },
					{ name: "Menu 5" },
					{ name: "Menu 6" },
				]);

			const result = await getRandomRecommendations(db, 5);
			expect(result).toHaveLength(5);
		});

		it("返却リストに重複がない", async () => {
			await db
				.insert(menus)
				.values([{ name: "Menu X" }, { name: "Menu Y" }, { name: "Menu Z" }]);

			const result = await getRandomRecommendations(db, 5);
			const ids = result.map((r) => r.menu_id);
			expect(new Set(ids).size).toBe(ids.length);
		});

		it("1ヶ月以上食べていないメニューのみ返す（最近食べたメニューは除外）", async () => {
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Old Menu" }, { name: "Recent Menu" }])
				.returning();

			const twoMonthsAgo = new Date();
			twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
			const yesterday = new Date();
			yesterday.setDate(yesterday.getDate() - 1);

			await db.insert(histories).values([
				{
					menu_id: menuRows[0].id,
					ate_date: twoMonthsAgo.toISOString().split("T")[0],
					meal_type: "dinner",
				},
				{
					menu_id: menuRows[1].id,
					ate_date: yesterday.toISOString().split("T")[0],
					meal_type: "dinner",
				},
			]);

			const result = await getRandomRecommendations(db, 5);
			expect(result).toHaveLength(1);
			expect(result[0].menu_name).toBe("Old Menu");
		});

		it("days_since_last_ate が正しく計算される", async () => {
			const menuRows = await db
				.insert(menus)
				.values([{ name: "Old Menu" }])
				.returning();

			const sixtyOneDaysAgo = new Date();
			sixtyOneDaysAgo.setDate(sixtyOneDaysAgo.getDate() - 61);
			await db.insert(histories).values({
				menu_id: menuRows[0].id,
				ate_date: sixtyOneDaysAgo.toISOString().split("T")[0],
				meal_type: "dinner",
			});

			const result = await getRandomRecommendations(db, 5);
			expect(result).toHaveLength(1);
			expect(result[0].days_since_last_ate).toBeGreaterThanOrEqual(60);
		});

		it("一度も食べていないメニューは last_ate_date が null で返る", async () => {
			await db.insert(menus).values([{ name: "Never Eaten" }]);

			const result = await getRandomRecommendations(db, 5);
			expect(result).toHaveLength(1);
			expect(result[0].last_ate_date).toBeNull();
			expect(result[0].days_since_last_ate).toBeNull();
		});
	});
});
