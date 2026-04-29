import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { HistoriesRepository } from "../../repositories/recipe/histories.repository.js";
import {
	createRecipeHistory,
	deleteRecipeHistory,
	getRecipeHistories,
	getRecipeHistoryById,
	updateRecipeHistory,
} from "./histories.service.js";

/** モック用のレシピ履歴データ */
const makeHistory = (
	overrides: Partial<{
		id: number;
		menu_id: number;
		chain_id: number | null;
		ate_date: string;
		meal_type: string;
		note: string | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	menu_id: 1,
	chain_id: null,
	ate_date: "2024-01-15",
	meal_type: "lunch",
	note: null,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの HistoriesRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<HistoriesRepository> = {},
): HistoriesRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeHistory()),
	update: vi.fn().mockResolvedValue(makeHistory()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getRecipeHistories
// ----------------------------------------------------------------
describe("getRecipeHistories", () => {
	it("期間を指定してレシピ履歴一覧を返す", async () => {
		const history = makeHistory();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([history]) });
		const options = { startDate: "2024-01-01", endDate: "2024-01-31" };
		const result = await getRecipeHistories(options, repo);
		expect(result).toHaveLength(1);
		expect(result[0].ate_date).toBe("2024-01-15");
		expect(repo.findAll).toHaveBeenCalledWith(options);
	});

	it("履歴がない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getRecipeHistories(
			{ startDate: "2024-01-01", endDate: "2024-01-31" },
			repo,
		);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getRecipeHistoryById
// ----------------------------------------------------------------
describe("getRecipeHistoryById", () => {
	it("IDでレシピ履歴を取得して返す", async () => {
		const history = makeHistory({ id: 5 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(history) });
		const result = await getRecipeHistoryById(5, repo);
		expect(result.id).toBe(5);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getRecipeHistoryById(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// createRecipeHistory
// ----------------------------------------------------------------
describe("createRecipeHistory", () => {
	it("新規レシピ履歴を作成して返す", async () => {
		const created = makeHistory({ ate_date: "2024-02-01" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const body = {
			menu_id: 1,
			chain_id: null,
			ate_date: "2024-02-01",
			meal_type: "lunch",
			note: null,
		};
		const result = await createRecipeHistory(body, repo);
		expect(result.ate_date).toBe("2024-02-01");
		expect(repo.create).toHaveBeenCalledWith(body);
	});
});

// ----------------------------------------------------------------
// updateRecipeHistory
// ----------------------------------------------------------------
describe("updateRecipeHistory", () => {
	it("レシピ履歴を更新して返す", async () => {
		const updated = makeHistory({ meal_type: "dinner" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const body = {
			menu_id: 1,
			chain_id: null,
			ate_date: "2024-01-15",
			meal_type: "dinner",
			note: null,
		};
		const result = await updateRecipeHistory(1, body, repo);
		expect(result.meal_type).toBe("dinner");
		expect(repo.update).toHaveBeenCalledWith(1, body);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const body = {
			menu_id: 1,
			chain_id: null,
			ate_date: "2024-01-15",
			meal_type: "lunch",
			note: null,
		};
		await expect(updateRecipeHistory(999, body, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteRecipeHistory
// ----------------------------------------------------------------
describe("deleteRecipeHistory", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteRecipeHistory(1, repo)).resolves.toBeUndefined();
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteRecipeHistory(999, repo)).rejects.toThrow(NotFoundError);
	});
});
