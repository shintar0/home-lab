import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import {
	getRandomRecommendation,
	getRandomRecommendations,
} from "./recommendation.service.js";

const makeRepo = (
	rows: { menu_id: number; menu_name: string; last_ate_date: string | null }[],
): RecommendationRepository => ({
	findMenuLastAteDates: vi.fn().mockResolvedValue(rows),
});

/** 今日から N 日前の日付文字列（YYYY-MM-DD）を返す */
const daysAgo = (n: number): string => {
	const d = new Date();
	d.setDate(d.getDate() - n);
	return d.toISOString().split("T")[0];
};

describe("recipe.recommendation.service", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("getRandomRecommendation", () => {
		it("メニューがない場合、nullを返す", async () => {
			const repo = makeRepo([]);
			const result = await getRandomRecommendation(repo);
			expect(result).toBeNull();
		});

		it("すべてのメニューが1ヶ月以内に食べられている場合、nullを返す", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Recent Menu", last_ate_date: daysAgo(1) },
			]);
			const result = await getRandomRecommendation(repo);
			expect(result).toBeNull();
		});

		it("1ヶ月以上食べていないメニューがある場合、そのメニューを返す", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Old Menu", last_ate_date: daysAgo(61) },
			]);
			const result = await getRandomRecommendation(repo);
			expect(result).not.toBeNull();
			expect(result?.menu_id).toBe(1);
			expect(result?.menu_name).toBe("Old Menu");
			expect(result?.days_since_last_ate).toBeGreaterThanOrEqual(60);
		});

		it("一度も食べていないメニューがある場合、そのメニューを返す", async () => {
			const repo = makeRepo([
				{ menu_id: 2, menu_name: "Never Eaten Menu", last_ate_date: null },
			]);
			const result = await getRandomRecommendation(repo);
			expect(result).not.toBeNull();
			expect(result?.menu_id).toBe(2);
			expect(result?.menu_name).toBe("Never Eaten Menu");
			expect(result?.last_ate_date).toBeNull();
			expect(result?.days_since_last_ate).toBeNull();
		});

		it("複数の候補がある場合、いずれかをランダムに返す", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Old Menu 1", last_ate_date: daysAgo(61) },
				{ menu_id: 2, menu_name: "Old Menu 2", last_ate_date: daysAgo(62) },
			]);
			const result = await getRandomRecommendation(repo);
			expect(result).not.toBeNull();
			expect([1, 2]).toContain(result?.menu_id);
		});
	});

	describe("getRandomRecommendations", () => {
		it("メニューがない場合、空配列を返す", async () => {
			const repo = makeRepo([]);
			const result = await getRandomRecommendations(repo, 5);
			expect(result).toEqual([]);
		});

		it("すべてのメニューが1ヶ月以内に食べられている場合、空配列を返す", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Recent Menu", last_ate_date: daysAgo(1) },
			]);
			const result = await getRandomRecommendations(repo, 5);
			expect(result).toEqual([]);
		});

		it("候補が count 未満の場合、全件返す", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Menu A", last_ate_date: null },
				{ menu_id: 2, menu_name: "Menu B", last_ate_date: null },
			]);
			const result = await getRandomRecommendations(repo, 5);
			expect(result).toHaveLength(2);
		});

		it("候補が count 以上の場合、count 件返す", async () => {
			const rows = Array.from({ length: 6 }, (_, i) => ({
				menu_id: i + 1,
				menu_name: `Menu ${i + 1}`,
				last_ate_date: null as string | null,
			}));
			const repo = makeRepo(rows);
			const result = await getRandomRecommendations(repo, 5);
			expect(result).toHaveLength(5);
		});

		it("返却リストに重複がない", async () => {
			const rows = Array.from({ length: 3 }, (_, i) => ({
				menu_id: i + 1,
				menu_name: `Menu ${["X", "Y", "Z"][i]}`,
				last_ate_date: null as string | null,
			}));
			const repo = makeRepo(rows);
			const result = await getRandomRecommendations(repo, 5);
			const ids = result.map((r) => r.menu_id);
			expect(new Set(ids).size).toBe(ids.length);
		});

		it("1ヶ月以上食べていないメニューのみ返す（最近食べたメニューは除外）", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Old Menu", last_ate_date: daysAgo(61) },
				{ menu_id: 2, menu_name: "Recent Menu", last_ate_date: daysAgo(1) },
			]);
			const result = await getRandomRecommendations(repo, 5);
			expect(result).toHaveLength(1);
			expect(result[0].menu_name).toBe("Old Menu");
		});

		it("days_since_last_ate が正しく計算される", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Old Menu", last_ate_date: daysAgo(61) },
			]);
			const result = await getRandomRecommendations(repo, 5);
			expect(result).toHaveLength(1);
			expect(result[0].days_since_last_ate).toBeGreaterThanOrEqual(60);
		});

		it("一度も食べていないメニューは last_ate_date が null で返る", async () => {
			const repo = makeRepo([
				{ menu_id: 1, menu_name: "Never Eaten", last_ate_date: null },
			]);
			const result = await getRandomRecommendations(repo, 5);
			expect(result).toHaveLength(1);
			expect(result[0].last_ate_date).toBeNull();
			expect(result[0].days_since_last_ate).toBeNull();
		});
	});
});
