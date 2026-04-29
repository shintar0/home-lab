import { describe, expect, it, vi } from "vitest";
import type { Companion } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CompanionRepository } from "../../repositories/golf/companion.repository.js";
import {
	attachCompanionToRound,
	createCompanion,
	deleteCompanion,
	detachCompanionFromRound,
	getCompanionById,
	getCompanions,
	getCompanionsByRoundId,
	updateCompanion,
} from "./companion.service.js";

const NOW = new Date("2024-01-01T00:00:00.000Z");

/** テスト用同伴者を生成するヘルパー */
const makeCompanion = (id: number, name = `同伴者${id}`): Companion => ({
	id,
	name,
	icon: null,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<CompanionRepository> = {},
): CompanionRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeCompanion(1)),
	update: vi.fn().mockResolvedValue(makeCompanion(1)),
	delete: vi.fn().mockResolvedValue(true),
	findByRoundId: vi.fn().mockResolvedValue([]),
	attachToRound: vi.fn().mockResolvedValue(undefined),
	detachFromRound: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getCompanions
// ----------------------------------------------------------------
describe("getCompanions", () => {
	it("同伴者一覧を返す", async () => {
		const companions = [makeCompanion(1), makeCompanion(2)];
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue(companions) });
		const result = await getCompanions(repo);
		expect(result).toHaveLength(2);
	});

	it("0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getCompanions(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getCompanionById
// ----------------------------------------------------------------
describe("getCompanionById", () => {
	it("指定IDの同伴者を返す", async () => {
		const companion = makeCompanion(1);
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(companion) });
		const result = await getCompanionById(1, repo);
		expect(result.id).toBe(1);
		expect(result.name).toBe("同伴者1");
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getCompanionById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createCompanion
// ----------------------------------------------------------------
describe("createCompanion", () => {
	it("作成された同伴者を返す", async () => {
		const companion = makeCompanion(1, "田中太郎");
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(companion) });
		const result = await createCompanion({ name: "田中太郎" }, repo);
		expect(result.name).toBe("田中太郎");
	});

	it("icon が undefined の場合は null として create に渡す", async () => {
		const repo = mockRepo();
		await createCompanion({ name: "テスト" }, repo);
		expect(repo.create).toHaveBeenCalledWith({ name: "テスト", icon: null });
	});

	it("icon が指定されている場合はそのまま渡す", async () => {
		const repo = mockRepo();
		await createCompanion({ name: "テスト", icon: "base64data" }, repo);
		expect(repo.create).toHaveBeenCalledWith({
			name: "テスト",
			icon: "base64data",
		});
	});
});

// ----------------------------------------------------------------
// updateCompanion
// ----------------------------------------------------------------
describe("updateCompanion", () => {
	it("更新された同伴者を返す", async () => {
		const updated = makeCompanion(1, "更新後名前");
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const result = await updateCompanion(1, { name: "更新後名前" }, repo);
		expect(result.name).toBe("更新後名前");
	});

	it("リポジトリが undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(updateCompanion(999, { name: "x" }, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteCompanion
// ----------------------------------------------------------------
describe("deleteCompanion", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteCompanion(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteCompanion(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// getCompanionsByRoundId
// ----------------------------------------------------------------
describe("getCompanionsByRoundId", () => {
	it("指定ラウンドIDの同伴者一覧を返す", async () => {
		const companions = [makeCompanion(1), makeCompanion(2)];
		const repo = mockRepo({
			findByRoundId: vi.fn().mockResolvedValue(companions),
		});
		const result = await getCompanionsByRoundId(10, repo);
		expect(result).toHaveLength(2);
		expect(repo.findByRoundId).toHaveBeenCalledWith(10);
	});
});

// ----------------------------------------------------------------
// attachCompanionToRound
// ----------------------------------------------------------------
describe("attachCompanionToRound", () => {
	it("ラウンドに同伴者を紐付ける", async () => {
		const repo = mockRepo({
			attachToRound: vi.fn().mockResolvedValue(undefined),
		});
		await expect(attachCompanionToRound(10, 1, repo)).resolves.toBeUndefined();
		expect(repo.attachToRound).toHaveBeenCalledWith(10, 1);
	});
});

// ----------------------------------------------------------------
// detachCompanionFromRound
// ----------------------------------------------------------------
describe("detachCompanionFromRound", () => {
	it("正常に紐付けを外せる場合は何も返さない", async () => {
		const repo = mockRepo({ detachFromRound: vi.fn().mockResolvedValue(true) });
		await expect(
			detachCompanionFromRound(10, 1, repo),
		).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			detachFromRound: vi.fn().mockResolvedValue(false),
		});
		await expect(detachCompanionFromRound(10, 999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
