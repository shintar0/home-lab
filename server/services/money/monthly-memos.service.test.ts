import { describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { AssetsRepository } from "../../repositories/money/assets.repository.js";
import type { MonthlyMemosRepository } from "../../repositories/money/monthly-memos.repository.js";
import {
	deleteMonthlyMemo,
	getMonthlyMemoById,
	getMonthlyMemos,
	upsertMonthlyMemo,
} from "./monthly-memos.service.js";

/** モック用の月間メモデータ */
const makeMemo = (
	overrides: Partial<{
		id: number;
		year: number;
		month: number;
		memo: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	year: 2024,
	month: 1,
	memo: "テストメモ",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの MonthlyMemosRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<MonthlyMemosRepository> = {},
): MonthlyMemosRepository => ({
	findByRange: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(null),
	findByYearMonth: vi.fn().mockResolvedValue(null),
	create: vi.fn().mockResolvedValue(makeMemo()),
	update: vi.fn().mockResolvedValue(makeMemo()),
	delete: vi.fn().mockResolvedValue(undefined),
	...overrides,
});

/**
 * モックの AssetsRepository を生成するヘルパー
 * isMonthLocked で月のロック状態を制御する
 */
const mockAssetsRepo = (locked = false): AssetsRepository => ({
	findByYearMonthRange: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	findByYearMonth: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(undefined),
	update: vi.fn().mockResolvedValue(undefined),
	delete: vi.fn().mockResolvedValue(false),
	isMonthLocked: vi.fn().mockResolvedValue(locked),
});

// ----------------------------------------------------------------
// getMonthlyMemos
// ----------------------------------------------------------------
describe("getMonthlyMemos", () => {
	it("年月範囲を指定して月間メモ一覧を返す", async () => {
		const memo = makeMemo();
		const repo = mockRepo({ findByRange: vi.fn().mockResolvedValue([memo]) });
		const result = await getMonthlyMemos(2024, 1, 2024, 3, repo);
		expect(result).toHaveLength(1);
		// startYear*100+startMonth=202401, endYear*100+endMonth=202403 が渡される
		expect(repo.findByRange).toHaveBeenCalledWith(202401, 202403);
	});

	it("月間メモがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findByRange: vi.fn().mockResolvedValue([]) });
		const result = await getMonthlyMemos(2024, 1, 2024, 1, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getMonthlyMemoById
// ----------------------------------------------------------------
describe("getMonthlyMemoById", () => {
	it("IDで月間メモを取得して返す", async () => {
		const memo = makeMemo({ id: 3 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(memo) });
		const result = await getMonthlyMemoById(3, repo);
		expect(result.id).toBe(3);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(null) });
		await expect(getMonthlyMemoById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// upsertMonthlyMemo
// ----------------------------------------------------------------
describe("upsertMonthlyMemo", () => {
	it("ロックされていない月・既存なし → 新規作成する", async () => {
		const created = makeMemo();
		const repo = mockRepo({
			findByYearMonth: vi.fn().mockResolvedValue(null),
			create: vi.fn().mockResolvedValue(created),
		});
		const assetsRepo = mockAssetsRepo(false);
		const body = { year: 2024, month: 1, memo: "テストメモ" };
		const result = await upsertMonthlyMemo(body, repo, assetsRepo);
		expect(result).toEqual(created);
		expect(repo.create).toHaveBeenCalled();
	});

	it("ロックされていない月・既存あり → 更新する", async () => {
		const existing = makeMemo({ id: 1 });
		const updated = makeMemo({ memo: "更新メモ" });
		const repo = mockRepo({
			findByYearMonth: vi.fn().mockResolvedValue(existing),
			update: vi.fn().mockResolvedValue(updated),
		});
		const assetsRepo = mockAssetsRepo(false);
		const body = { year: 2024, month: 1, memo: "更新メモ" };
		const result = await upsertMonthlyMemo(body, repo, assetsRepo);
		expect(result.memo).toBe("更新メモ");
		expect(repo.update).toHaveBeenCalledWith(existing.id, body);
	});

	it("ロックされている月は ForbiddenError をスロー", async () => {
		const repo = mockRepo();
		const assetsRepo = mockAssetsRepo(true);
		const body = { year: 2024, month: 1, memo: "テストメモ" };
		await expect(upsertMonthlyMemo(body, repo, assetsRepo)).rejects.toThrow(
			ForbiddenError,
		);
		// ロック時は create/update が呼ばれないこと
		expect(repo.create).not.toHaveBeenCalled();
		expect(repo.update).not.toHaveBeenCalled();
	});
});

// ----------------------------------------------------------------
// deleteMonthlyMemo
// ----------------------------------------------------------------
describe("deleteMonthlyMemo", () => {
	it("ロックされていない月のメモを正常に削除できる", async () => {
		const memo = makeMemo();
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(memo),
			delete: vi.fn().mockResolvedValue(undefined),
		});
		const assetsRepo = mockAssetsRepo(false);
		await expect(
			deleteMonthlyMemo(1, repo, assetsRepo),
		).resolves.toBeUndefined();
		expect(repo.delete).toHaveBeenCalledWith(1);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(null) });
		const assetsRepo = mockAssetsRepo(false);
		await expect(deleteMonthlyMemo(999, repo, assetsRepo)).rejects.toThrow(
			NotFoundError,
		);
	});

	it("ロックされている月のメモは ForbiddenError をスロー", async () => {
		const memo = makeMemo();
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(memo) });
		const assetsRepo = mockAssetsRepo(true);
		await expect(deleteMonthlyMemo(1, repo, assetsRepo)).rejects.toThrow(
			ForbiddenError,
		);
		expect(repo.delete).not.toHaveBeenCalled();
	});
});
