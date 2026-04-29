import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ChildrenRepository } from "../../repositories/growth/children.repository.js";
import {
	createChild,
	deleteChild,
	getChildById,
	getChildren,
	updateChild,
} from "./children.service.js";

/** モック用の子供データを生成するヘルパー */
const makeChild = (
	overrides: Partial<{
		id: number;
		name: string;
		birth_date: string;
		sex: "male" | "female";
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テスト太郎",
	birth_date: "2020-01-01",
	sex: "male" as const,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<ChildrenRepository> = {},
): ChildrenRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeChild()),
	create: vi.fn().mockResolvedValue(makeChild()),
	update: vi.fn().mockResolvedValue(makeChild()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getChildren
// ----------------------------------------------------------------
describe("getChildren", () => {
	it("Repository から全子供を返す", async () => {
		const child = makeChild();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([child]) });
		const result = await getChildren(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テスト太郎");
	});

	it("子供がいない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getChildren(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getChildById
// ----------------------------------------------------------------
describe("getChildById", () => {
	it("指定IDの子供を返す", async () => {
		const child = makeChild({ id: 1 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(child) });
		const result = await getChildById(1, repo);
		expect(result.id).toBe(1);
		expect(result.name).toBe("テスト太郎");
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getChildById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createChild
// ----------------------------------------------------------------
describe("createChild", () => {
	it("新規作成した子供を返す", async () => {
		const child = makeChild({ name: "新しい子" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(child) });
		const result = await createChild(
			{ name: "新しい子", birth_date: new Date("2021-05-01"), sex: "male" },
			repo,
		);
		expect(result.name).toBe("新しい子");
	});
});

// ----------------------------------------------------------------
// updateChild
// ----------------------------------------------------------------
describe("updateChild", () => {
	it("更新した子供を返す", async () => {
		const child = makeChild({ name: "更新後の名前" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(child) });
		const result = await updateChild(
			1,
			{ name: "更新後の名前", birth_date: new Date("2020-01-01"), sex: "male" },
			repo,
		);
		expect(result.name).toBe("更新後の名前");
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updateChild(
				999,
				{ name: "不在", birth_date: new Date("2020-01-01"), sex: "male" },
				repo,
			),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteChild
// ----------------------------------------------------------------
describe("deleteChild", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteChild(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteChild(999, repo)).rejects.toThrow(NotFoundError);
	});
});
