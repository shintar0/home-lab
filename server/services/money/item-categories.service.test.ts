import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ItemCategoriesRepository } from "../../repositories/money/item-categories.repository.js";
import {
	deleteItemCategory,
	getItemCategories,
	getItemCategoryById,
	upsertItemCategory,
} from "./item-categories.service.js";

/** モック用の品目カテゴリデータ */
const makeItemCategory = (
	overrides: Partial<{
		id: number;
		name: string;
		category_id: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "ランチ",
	category_id: 1,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モック用の品目カテゴリ詳細データ */
const makeItemCategoryWithDetail = (overrides = {}) => ({
	...makeItemCategory(),
	category_name: "食費",
	category_group_id: 1,
	category_group_name: "生活費",
	category_group_type: "expense" as const,
	category_group_color: "#FF5733",
	category_group_material_icon_name: "restaurant",
	...overrides,
});

/** モックの ItemCategoriesRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<ItemCategoriesRepository> = {},
): ItemCategoriesRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	upsert: vi.fn().mockResolvedValue(makeItemCategory()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getItemCategories
// ----------------------------------------------------------------
describe("getItemCategories", () => {
	it("クエリパラメータを渡して品目カテゴリ一覧を返す", async () => {
		const item = makeItemCategoryWithDetail();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([item]) });
		const params = { search: null, category_id: null, limit: null };
		const result = await getItemCategories(params, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("ランチ");
		expect(repo.findAll).toHaveBeenCalledWith(params);
	});

	it("品目カテゴリがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getItemCategories(
			{ search: null, category_id: null, limit: null },
			repo,
		);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getItemCategoryById
// ----------------------------------------------------------------
describe("getItemCategoryById", () => {
	it("IDで品目カテゴリを取得して返す", async () => {
		const item = makeItemCategory({ id: 5 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(item) });
		const result = await getItemCategoryById(5, repo);
		expect(result.id).toBe(5);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getItemCategoryById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// upsertItemCategory
// ----------------------------------------------------------------
describe("upsertItemCategory", () => {
	it("IDを指定した場合は更新として upsert を呼ぶ", async () => {
		const item = makeItemCategory({ id: 1 });
		const repo = mockRepo({ upsert: vi.fn().mockResolvedValue(item) });
		const body = { name: "ランチ", category_id: 1 };
		const result = await upsertItemCategory(1, body, repo);
		expect(result.id).toBe(1);
		expect(repo.upsert).toHaveBeenCalledWith(1, body);
	});

	it("IDが null の場合は新規作成として upsert を呼ぶ", async () => {
		const item = makeItemCategory();
		const repo = mockRepo({ upsert: vi.fn().mockResolvedValue(item) });
		const body = { name: "ディナー", category_id: 1 };
		const result = await upsertItemCategory(null, body, repo);
		expect(result).toEqual(item);
		expect(repo.upsert).toHaveBeenCalledWith(null, body);
	});
});

// ----------------------------------------------------------------
// deleteItemCategory
// ----------------------------------------------------------------
describe("deleteItemCategory", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteItemCategory(1, repo)).resolves.toBeUndefined();
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteItemCategory(999, repo)).rejects.toThrow(NotFoundError);
	});
});
