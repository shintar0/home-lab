import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MenusRepository } from "../../repositories/recipe/menus.repository.js";
import {
	createRecipeMenu,
	deleteRecipeMenu,
	getRecipeMenuById,
	getRecipeMenus,
	updateRecipeMenu,
} from "./menus.service.js";

/** モック用のレシピメニューデータ */
const makeMenu = (
	overrides: Partial<{
		id: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "カレーライス",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの MenusRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<MenusRepository> = {},
): MenusRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeMenu()),
	update: vi.fn().mockResolvedValue(makeMenu()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getRecipeMenus
// ----------------------------------------------------------------
describe("getRecipeMenus", () => {
	it("全レシピメニュー一覧を返す", async () => {
		const menu = makeMenu();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([menu]) });
		const result = await getRecipeMenus(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("カレーライス");
	});

	it("メニューがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getRecipeMenus(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getRecipeMenuById
// ----------------------------------------------------------------
describe("getRecipeMenuById", () => {
	it("IDでレシピメニューを取得して返す", async () => {
		const menu = makeMenu({ id: 3 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(menu) });
		const result = await getRecipeMenuById(3, repo);
		expect(result.id).toBe(3);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getRecipeMenuById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createRecipeMenu
// ----------------------------------------------------------------
describe("createRecipeMenu", () => {
	it("新規レシピメニューを作成して返す", async () => {
		const created = makeMenu({ name: "ラーメン" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const body = { name: "ラーメン" };
		const result = await createRecipeMenu(body, repo);
		expect(result.name).toBe("ラーメン");
		expect(repo.create).toHaveBeenCalledWith(body);
	});
});

// ----------------------------------------------------------------
// updateRecipeMenu
// ----------------------------------------------------------------
describe("updateRecipeMenu", () => {
	it("レシピメニューを更新して返す", async () => {
		const updated = makeMenu({ name: "チャーハン" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const body = { name: "チャーハン" };
		const result = await updateRecipeMenu(1, body, repo);
		expect(result.name).toBe("チャーハン");
		expect(repo.update).toHaveBeenCalledWith(1, body);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const body = { name: "x" };
		await expect(updateRecipeMenu(999, body, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteRecipeMenu
// ----------------------------------------------------------------
describe("deleteRecipeMenu", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteRecipeMenu(1, repo)).resolves.toBeUndefined();
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteRecipeMenu(999, repo)).rejects.toThrow(NotFoundError);
	});
});
