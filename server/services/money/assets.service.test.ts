import { describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { AssetsRepository } from "../../repositories/money/assets.repository.js";
import {
	deleteAsset,
	getAssetById,
	getAssets,
	isMonthLocked,
	lockMonth,
	upsertAsset,
} from "./assets.service.js";

/** モック用の資産データ */
const makeAsset = (
	overrides: Partial<{
		id: number;
		year: number;
		month: number;
		cash: number;
		investment: number;
		points: number;
		locked: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	year: 2024,
	month: 1,
	cash: 100000,
	investment: 200000,
	points: 5000,
	locked: 0,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの AssetsRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<AssetsRepository> = {},
): AssetsRepository => ({
	findByYearMonthRange: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	findByYearMonth: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeAsset()),
	update: vi.fn().mockResolvedValue(makeAsset()),
	delete: vi.fn().mockResolvedValue(true),
	isMonthLocked: vi.fn().mockResolvedValue(false),
	...overrides,
});

// ----------------------------------------------------------------
// getAssets
// ----------------------------------------------------------------
describe("getAssets", () => {
	it("年月範囲を指定して資産一覧を返す", async () => {
		const asset = makeAsset();
		const repo = mockRepo({
			findByYearMonthRange: vi.fn().mockResolvedValue([asset]),
		});
		const result = await getAssets(2024, 1, 2024, 3, repo);
		expect(result).toHaveLength(1);
		expect(result[0].year).toBe(2024);
		expect(repo.findByYearMonthRange).toHaveBeenCalledWith(2024, 1, 2024, 3);
	});

	it("資産がない場合は空配列を返す", async () => {
		const repo = mockRepo({
			findByYearMonthRange: vi.fn().mockResolvedValue([]),
		});
		const result = await getAssets(2024, 1, 2024, 1, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getAssetById
// ----------------------------------------------------------------
describe("getAssetById", () => {
	it("IDで資産を取得して返す", async () => {
		const asset = makeAsset({ id: 5 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(asset) });
		const result = await getAssetById(5, repo);
		expect(result.id).toBe(5);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getAssetById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// upsertAsset
// ----------------------------------------------------------------
describe("upsertAsset", () => {
	it("既存データがない場合は新規作成する", async () => {
		const created = makeAsset();
		const repo = mockRepo({
			findByYearMonth: vi.fn().mockResolvedValue(undefined),
			create: vi.fn().mockResolvedValue(created),
		});
		const body = {
			year: 2024,
			month: 1,
			cash: 100000,
			investment: 200000,
			points: 5000,
			locked: 0,
		};
		const result = await upsertAsset(body, repo);
		expect(result).toEqual(created);
		expect(repo.create).toHaveBeenCalled();
	});

	it("既存データがある場合は更新する", async () => {
		const existing = makeAsset({ id: 1, locked: 0 });
		const updated = makeAsset({ cash: 150000 });
		const repo = mockRepo({
			findByYearMonth: vi.fn().mockResolvedValue(existing),
			update: vi.fn().mockResolvedValue(updated),
		});
		const body = {
			year: 2024,
			month: 1,
			cash: 150000,
			investment: 200000,
			points: 5000,
			locked: 0,
		};
		const result = await upsertAsset(body, repo);
		expect(result.cash).toBe(150000);
		expect(repo.update).toHaveBeenCalledWith(existing.id, body);
	});

	it("ロックされている月は ForbiddenError をスロー", async () => {
		const existing = makeAsset({ locked: 1 });
		const repo = mockRepo({
			findByYearMonth: vi.fn().mockResolvedValue(existing),
		});
		const body = {
			year: 2024,
			month: 1,
			cash: 100000,
			investment: 200000,
			points: 5000,
			locked: 0,
		};
		await expect(upsertAsset(body, repo)).rejects.toThrow(ForbiddenError);
	});
});

// ----------------------------------------------------------------
// deleteAsset
// ----------------------------------------------------------------
describe("deleteAsset", () => {
	it("正常に削除できる", async () => {
		const asset = makeAsset({ locked: 0 });
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(asset),
			delete: vi.fn().mockResolvedValue(true),
		});
		await expect(deleteAsset(1, repo)).resolves.toBeUndefined();
		expect(repo.delete).toHaveBeenCalledWith(1);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(deleteAsset(999, repo)).rejects.toThrow(NotFoundError);
	});

	it("ロックされている月は ForbiddenError をスロー", async () => {
		const asset = makeAsset({ locked: 1 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(asset) });
		await expect(deleteAsset(1, repo)).rejects.toThrow(ForbiddenError);
	});
});

// ----------------------------------------------------------------
// isMonthLocked
// ----------------------------------------------------------------
describe("isMonthLocked", () => {
	it("ロック済みの月は true を返す", async () => {
		const repo = mockRepo({ isMonthLocked: vi.fn().mockResolvedValue(true) });
		const result = await isMonthLocked(2024, 1, repo);
		expect(result).toBe(true);
		expect(repo.isMonthLocked).toHaveBeenCalledWith(2024, 1);
	});

	it("未ロックの月は false を返す", async () => {
		const repo = mockRepo({ isMonthLocked: vi.fn().mockResolvedValue(false) });
		const result = await isMonthLocked(2024, 1, repo);
		expect(result).toBe(false);
	});
});

// ----------------------------------------------------------------
// lockMonth
// ----------------------------------------------------------------
describe("lockMonth", () => {
	it("既存データがある場合はロック状態を更新する", async () => {
		const existing = makeAsset({ locked: 0 });
		const updated = makeAsset({ locked: 1 });
		const repo = mockRepo({
			findByYearMonth: vi.fn().mockResolvedValue(existing),
			update: vi.fn().mockResolvedValue(updated),
		});
		const result = await lockMonth(2024, 1, 1, repo);
		expect(result.locked).toBe(1);
		expect(repo.update).toHaveBeenCalledWith(existing.id, { locked: 1 });
	});

	it("既存データがない場合は新規作成してロック状態を設定する", async () => {
		const created = makeAsset({ locked: 1 });
		const repo = mockRepo({
			findByYearMonth: vi.fn().mockResolvedValue(undefined),
			create: vi.fn().mockResolvedValue(created),
		});
		const result = await lockMonth(2024, 1, 1, repo);
		expect(result.locked).toBe(1);
		expect(repo.create).toHaveBeenCalledWith({
			year: 2024,
			month: 1,
			cash: 0,
			investment: 0,
			points: 0,
			locked: 1,
		});
	});
});
