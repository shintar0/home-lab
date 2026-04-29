import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CategoryGroupsRepository } from "../../repositories/money/category-groups.repository.js";
import {
	createCategoryGroup,
	deleteCategoryGroup,
	getCategoryGroupById,
	getCategoryGroups,
	updateCategoryGroup,
} from "./category-groups.service.js";

/** モック用のカテゴリグループデータ */
const makeGroup = (
	overrides: Partial<{
		id: number;
		name: string;
		type: string;
		color: string;
		material_icon_name: string;
		enabled: number;
		budget: number | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "食費グループ",
	type: "expense",
	color: "#FF5733",
	material_icon_name: "restaurant",
	enabled: 1,
	budget: null,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの CategoryGroupsRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<CategoryGroupsRepository> = {},
): CategoryGroupsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeGroup()),
	update: vi.fn().mockResolvedValue(makeGroup()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getCategoryGroups
// ----------------------------------------------------------------
describe("getCategoryGroups", () => {
	it("全カテゴリグループ一覧を返す", async () => {
		const group = makeGroup();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([group]) });
		const result = await getCategoryGroups(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("食費グループ");
	});

	it("グループがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getCategoryGroups(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getCategoryGroupById
// ----------------------------------------------------------------
describe("getCategoryGroupById", () => {
	it("IDでカテゴリグループを取得して返す", async () => {
		const group = makeGroup({ id: 2 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(group) });
		const result = await getCategoryGroupById(2, repo);
		expect(result.id).toBe(2);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getCategoryGroupById(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// createCategoryGroup
// ----------------------------------------------------------------
describe("createCategoryGroup", () => {
	it("新規カテゴリグループを作成して返す", async () => {
		const created = makeGroup({ name: "収入グループ" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const body = {
			name: "収入グループ",
			type: "income",
			color: "#00FF00",
			material_icon_name: "attach_money",
			enabled: 1,
			budget: null,
		};
		const result = await createCategoryGroup(body, repo);
		expect(result.name).toBe("収入グループ");
		expect(repo.create).toHaveBeenCalledWith(body);
	});
});

// ----------------------------------------------------------------
// updateCategoryGroup
// ----------------------------------------------------------------
describe("updateCategoryGroup", () => {
	it("カテゴリグループを更新して返す", async () => {
		const updated = makeGroup({ name: "更新グループ" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const body = {
			name: "更新グループ",
			type: "expense",
			color: "#FF5733",
			material_icon_name: "restaurant",
			enabled: 1,
			budget: null,
		};
		const result = await updateCategoryGroup(1, body, repo);
		expect(result.name).toBe("更新グループ");
		expect(repo.update).toHaveBeenCalledWith(1, body);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const body = {
			name: "x",
			type: "expense",
			color: "#FF5733",
			material_icon_name: "restaurant",
			enabled: 1,
			budget: null,
		};
		await expect(updateCategoryGroup(999, body, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteCategoryGroup
// ----------------------------------------------------------------
describe("deleteCategoryGroup", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteCategoryGroup(1, repo)).resolves.toBeUndefined();
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteCategoryGroup(999, repo)).rejects.toThrow(NotFoundError);
	});
});
