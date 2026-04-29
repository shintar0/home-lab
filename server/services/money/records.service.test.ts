import { describe, expect, it, vi } from "vitest";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { AssetsRepository } from "../../repositories/money/assets.repository.js";
import type { RecordsRepository } from "../../repositories/money/records.repository.js";
import {
	deleteRecord,
	getRecordById,
	getRecords,
	upsertRecord,
} from "./records.service.js";

/** モック用のレコードデータ */
const makeRecord = (
	overrides: Partial<{
		id: number;
		category_id: number;
		amount: number;
		year: number;
		month: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	category_id: 1,
	amount: 5000,
	year: 2024,
	month: 1,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの RecordsRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<RecordsRepository> = {},
): RecordsRepository => ({
	findByRange: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(null),
	findByCriteria: vi.fn().mockResolvedValue(null),
	create: vi.fn().mockResolvedValue(makeRecord()),
	update: vi.fn().mockResolvedValue(makeRecord()),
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
// getRecords
// ----------------------------------------------------------------
describe("getRecords", () => {
	it("年月範囲を指定してレコード一覧を返す", async () => {
		const record = makeRecord();
		const repo = mockRepo({ findByRange: vi.fn().mockResolvedValue([record]) });
		const result = await getRecords(2024, 1, 2024, 3, repo);
		expect(result).toHaveLength(1);
		// startYear*100+startMonth=202401, endYear*100+endMonth=202403 が渡される
		expect(repo.findByRange).toHaveBeenCalledWith(202401, 202403);
	});

	it("レコードがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findByRange: vi.fn().mockResolvedValue([]) });
		const result = await getRecords(2024, 1, 2024, 1, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getRecordById
// ----------------------------------------------------------------
describe("getRecordById", () => {
	it("IDでレコードを取得して返す", async () => {
		const record = makeRecord({ id: 5 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(record) });
		const result = await getRecordById(5, repo);
		expect(result.id).toBe(5);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(null) });
		await expect(getRecordById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// upsertRecord
// ----------------------------------------------------------------
describe("upsertRecord", () => {
	it("ロックされていない月・既存なし → 新規作成する", async () => {
		const created = makeRecord();
		const repo = mockRepo({
			findByCriteria: vi.fn().mockResolvedValue(null),
			create: vi.fn().mockResolvedValue(created),
		});
		const assetsRepo = mockAssetsRepo(false);
		const body = { year: 2024, month: 1, category_id: 1, amount: 5000 };
		const result = await upsertRecord(body, repo, assetsRepo);
		expect(result).toEqual(created);
		expect(repo.create).toHaveBeenCalledWith(body);
	});

	it("ロックされていない月・既存あり → 更新する", async () => {
		const existing = makeRecord({ id: 1 });
		const updated = makeRecord({ amount: 8000 });
		const repo = mockRepo({
			findByCriteria: vi.fn().mockResolvedValue(existing),
			update: vi.fn().mockResolvedValue(updated),
		});
		const assetsRepo = mockAssetsRepo(false);
		const body = { year: 2024, month: 1, category_id: 1, amount: 8000 };
		const result = await upsertRecord(body, repo, assetsRepo);
		expect(result.amount).toBe(8000);
		expect(repo.update).toHaveBeenCalledWith(existing.id, body);
	});

	it("ロックされている月は ForbiddenError をスロー", async () => {
		const repo = mockRepo();
		const assetsRepo = mockAssetsRepo(true);
		const body = { year: 2024, month: 1, category_id: 1, amount: 5000 };
		await expect(upsertRecord(body, repo, assetsRepo)).rejects.toThrow(
			ForbiddenError,
		);
		// ロック時は create/update が呼ばれないこと
		expect(repo.create).not.toHaveBeenCalled();
		expect(repo.update).not.toHaveBeenCalled();
	});
});

// ----------------------------------------------------------------
// deleteRecord
// ----------------------------------------------------------------
describe("deleteRecord", () => {
	it("ロックされていない月のレコードを正常に削除できる", async () => {
		const record = makeRecord();
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(record),
			delete: vi.fn().mockResolvedValue(undefined),
		});
		const assetsRepo = mockAssetsRepo(false);
		await expect(deleteRecord(1, repo, assetsRepo)).resolves.toBeUndefined();
		expect(repo.delete).toHaveBeenCalledWith(1);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(null) });
		const assetsRepo = mockAssetsRepo(false);
		await expect(deleteRecord(999, repo, assetsRepo)).rejects.toThrow(
			NotFoundError,
		);
	});

	it("ロックされている月のレコードは ForbiddenError をスロー", async () => {
		const record = makeRecord();
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(record) });
		const assetsRepo = mockAssetsRepo(true);
		await expect(deleteRecord(1, repo, assetsRepo)).rejects.toThrow(
			ForbiddenError,
		);
		expect(repo.delete).not.toHaveBeenCalled();
	});
});
