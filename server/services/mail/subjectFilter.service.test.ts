import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { SubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";
import {
	deleteSubjectFilter,
	getSubjectFilterKeywords,
	getSubjectFilters,
	insertSubjectFilter,
	updateSubjectFilter,
} from "./subjectFilter.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用の件名フィルター行データ */
const makeFilter = (
	overrides: Partial<{
		id: number;
		keyword: string;
		memo: string | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	keyword: "スパム",
	memo: null,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<SubjectFilterRepository> = {},
): SubjectFilterRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findAllKeywords: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeFilter()),
	update: vi.fn().mockResolvedValue(makeFilter()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getSubjectFilters
// ----------------------------------------------------------------
describe("getSubjectFilters", () => {
	it("件名フィルター一覧を返す", async () => {
		const filter = makeFilter();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([filter]) });
		const result = await getSubjectFilters(repo);
		expect(result).toHaveLength(1);
		expect(result[0].keyword).toBe("スパム");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getSubjectFilters(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getSubjectFilterKeywords
// ----------------------------------------------------------------
describe("getSubjectFilterKeywords", () => {
	it("キーワードの一覧を返す", async () => {
		const repo = mockRepo({
			findAllKeywords: vi.fn().mockResolvedValue(["スパム", "広告"]),
		});
		const result = await getSubjectFilterKeywords(repo);
		expect(result).toEqual(["スパム", "広告"]);
	});

	it("登録がない場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getSubjectFilterKeywords(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// insertSubjectFilter
// ----------------------------------------------------------------
describe("insertSubjectFilter", () => {
	it("作成されたエントリを返す", async () => {
		const filter = makeFilter({ keyword: "新規キーワード" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(filter) });
		const result = await insertSubjectFilter(repo, {
			keyword: "新規キーワード",
		});
		expect(result.keyword).toBe("新規キーワード");
	});

	it("memo 付きで作成できる", async () => {
		const filter = makeFilter({ memo: "注意" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(filter) });
		const result = await insertSubjectFilter(repo, {
			keyword: "スパム",
			memo: "注意",
		});
		expect(result.memo).toBe("注意");
	});
});

// ----------------------------------------------------------------
// updateSubjectFilter
// ----------------------------------------------------------------
describe("updateSubjectFilter", () => {
	it("更新されたエントリを返す", async () => {
		const filter = makeFilter({ keyword: "更新キーワード" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(filter) });
		const result = await updateSubjectFilter(repo, 1, {
			keyword: "更新キーワード",
		});
		expect(result.keyword).toBe("更新キーワード");
		expect(repo.update).toHaveBeenCalledWith(1, { keyword: "更新キーワード" });
	});

	it("Repository が null を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(null) });
		await expect(
			updateSubjectFilter(repo, 999, { keyword: "x" }),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteSubjectFilter
// ----------------------------------------------------------------
describe("deleteSubjectFilter", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteSubjectFilter(repo, 1)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteSubjectFilter(repo, 999)).rejects.toThrow(NotFoundError);
	});
});
