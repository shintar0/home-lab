import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CategoriesRepository } from "../../repositories/money/categories.repository.js";
import {
	createCategory,
	deleteCategory,
	getCategories,
	getCategoryById,
	updateCategory,
} from "./categories.service.js";

/** モック用のカテゴリデータ */
const makeCategory = (
	overrides: Partial<{
		id: number;
		name: string;
		group_id: number;
		enabled: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "食費",
	group_id: 1,
	enabled: 1,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの CategoriesRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<CategoriesRepository> = {},
): CategoriesRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeCategory()),
	update: vi.fn().mockResolvedValue(makeCategory()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getCategories
// ----------------------------------------------------------------
describe("getCategories", () => {
	it("全カテゴリ一覧を返す", async () => {
		const category = makeCategory();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([category]) });
		const result = await getCategories(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("食費");
	});

	it("カテゴリがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getCategories(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getCategoryById
// ----------------------------------------------------------------
describe("getCategoryById", () => {
	it("IDでカテゴリを取得して返す", async () => {
		const category = makeCategory({ id: 3 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(category) });
		const result = await getCategoryById(3, repo);
		expect(result.id).toBe(3);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getCategoryById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createCategory
// ----------------------------------------------------------------
describe("createCategory", () => {
	it("新規カテゴリを作成して返す", async () => {
		const created = makeCategory({ name: "交通費" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const body = { name: "交通費", group_id: 1, enabled: 1 };
		const result = await createCategory(body, repo);
		expect(result.name).toBe("交通費");
		expect(repo.create).toHaveBeenCalledWith(body);
	});
});

// ----------------------------------------------------------------
// updateCategory
// ----------------------------------------------------------------
describe("updateCategory", () => {
	it("カテゴリを更新して返す", async () => {
		const updated = makeCategory({ name: "光熱費" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const body = { name: "光熱費", group_id: 1, enabled: 1 };
		const result = await updateCategory(1, body, repo);
		expect(result.name).toBe("光熱費");
		expect(repo.update).toHaveBeenCalledWith(1, body);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const body = { name: "x", group_id: 1, enabled: 1 };
		await expect(updateCategory(999, body, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteCategory
// ----------------------------------------------------------------
describe("deleteCategory", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteCategory(1, repo)).resolves.toBeUndefined();
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteCategory(999, repo)).rejects.toThrow(NotFoundError);
	});
});
