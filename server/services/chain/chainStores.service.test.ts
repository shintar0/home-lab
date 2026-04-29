import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ChainStoresRepository } from "../../repositories/chain/chainStores.repository.js";
import {
	createChainStore,
	deleteChainStore,
	getChainStoreById,
	getChainStores,
	updateChainStore,
} from "./chainStores.service.js";

const makeChainStoreWithTags = (
	overrides: Partial<{
		id: number;
		name: string;
		icon: string | null;
		created_at: Date;
		updated_at: Date;
		tags: { id: number; name: string; created_at: Date; updated_at: Date }[];
	}> = {},
) => ({
	id: 1,
	name: "テストチェーン",
	icon: null,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	tags: [],
	...overrides,
});

const mockRepo = (
	overrides: Partial<ChainStoresRepository> = {},
): ChainStoresRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	findAllWithTags: vi.fn().mockResolvedValue([]),
	findByIdWithTags: vi.fn().mockResolvedValue(makeChainStoreWithTags()),
	create: vi.fn().mockResolvedValue(makeChainStoreWithTags()),
	createWithTags: vi.fn().mockResolvedValue(makeChainStoreWithTags()),
	update: vi.fn().mockResolvedValue(makeChainStoreWithTags()),
	updateWithTags: vi.fn().mockResolvedValue(makeChainStoreWithTags()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getChainStores
// ----------------------------------------------------------------
describe("getChainStores", () => {
	it("タグ込みのチェーン店一覧を返す", async () => {
		const store = makeChainStoreWithTags({ name: "マクドナルド" });
		const repo = mockRepo({
			findAllWithTags: vi.fn().mockResolvedValue([store]),
		});
		const result = await getChainStores(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("マクドナルド");
		expect(repo.findAllWithTags).toHaveBeenCalled();
	});

	it("登録なしの場合は空配列を返す", async () => {
		const repo = mockRepo({ findAllWithTags: vi.fn().mockResolvedValue([]) });
		const result = await getChainStores(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getChainStoreById
// ----------------------------------------------------------------
describe("getChainStoreById", () => {
	it("指定IDのチェーン店をタグ込みで返す", async () => {
		const store = makeChainStoreWithTags({ id: 5, name: "スターバックス" });
		const repo = mockRepo({
			findByIdWithTags: vi.fn().mockResolvedValue(store),
		});
		const result = await getChainStoreById(5, repo);
		expect(result.name).toBe("スターバックス");
		expect(repo.findByIdWithTags).toHaveBeenCalledWith(5);
	});

	it("見つからない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({
			findByIdWithTags: vi.fn().mockResolvedValue(undefined),
		});
		await expect(getChainStoreById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createChainStore
// ----------------------------------------------------------------
describe("createChainStore", () => {
	it("タグ込みのチェーン店を作成して返す", async () => {
		const created = makeChainStoreWithTags({ name: "新規チェーン" });
		const repo = mockRepo({
			createWithTags: vi.fn().mockResolvedValue(created),
		});
		const result = await createChainStore({ name: "新規チェーン" }, repo);
		expect(result.name).toBe("新規チェーン");
		expect(repo.createWithTags).toHaveBeenCalledWith(
			{ name: "新規チェーン", icon: null },
			undefined,
		);
	});

	it("tag_idsが指定された場合はタグ付きで作成する", async () => {
		const created = makeChainStoreWithTags({ name: "タグ付きチェーン" });
		const repo = mockRepo({
			createWithTags: vi.fn().mockResolvedValue(created),
		});
		await createChainStore({ name: "タグ付きチェーン", tag_ids: [1, 2] }, repo);
		expect(repo.createWithTags).toHaveBeenCalledWith(
			{ name: "タグ付きチェーン", icon: null },
			[1, 2],
		);
	});
});

// ----------------------------------------------------------------
// updateChainStore
// ----------------------------------------------------------------
describe("updateChainStore", () => {
	it("更新されたチェーン店をタグ込みで返す", async () => {
		const updated = makeChainStoreWithTags({ name: "更新後チェーン" });
		const repo = mockRepo({
			updateWithTags: vi.fn().mockResolvedValue(updated),
		});
		const result = await updateChainStore(
			1,
			{ name: "更新後チェーン" },
			repo,
		);
		expect(result.name).toBe("更新後チェーン");
		expect(repo.updateWithTags).toHaveBeenCalledWith(
			1,
			{ name: "更新後チェーン", icon: null },
			undefined,
		);
	});

	it("Repositoryがundefinedを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({
			updateWithTags: vi.fn().mockResolvedValue(undefined),
		});
		await expect(
			updateChainStore(999, { name: "x" }, repo),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteChainStore
// ----------------------------------------------------------------
describe("deleteChainStore", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteChainStore(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteChainStore(999, repo)).rejects.toThrow(NotFoundError);
	});
});
