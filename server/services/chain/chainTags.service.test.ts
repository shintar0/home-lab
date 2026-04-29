import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ChainTagsRepository } from "../../repositories/chain/chainTags.repository.js";
import {
	createChainTag,
	deleteChainTag,
	getChainTags,
} from "./chainTags.service.js";

const makeChainTag = (
	overrides: Partial<{
		id: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テストタグ",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const mockRepo = (
	overrides: Partial<ChainTagsRepository> = {},
): ChainTagsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeChainTag()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getChainTags
// ----------------------------------------------------------------
describe("getChainTags", () => {
	it("チェーン店タグ一覧を返す", async () => {
		const tag = makeChainTag({ name: "ファストフード" });
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([tag]) });
		const result = await getChainTags(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("ファストフード");
		expect(repo.findAll).toHaveBeenCalled();
	});

	it("登録なしの場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getChainTags(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createChainTag
// ----------------------------------------------------------------
describe("createChainTag", () => {
	it("作成されたタグを返す", async () => {
		const created = makeChainTag({ name: "カフェ" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const result = await createChainTag("カフェ", repo);
		expect(result.name).toBe("カフェ");
		expect(repo.create).toHaveBeenCalledWith("カフェ");
	});
});

// ----------------------------------------------------------------
// deleteChainTag
// ----------------------------------------------------------------
describe("deleteChainTag", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteChainTag(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteChainTag(999, repo)).rejects.toThrow(NotFoundError);
	});
});
