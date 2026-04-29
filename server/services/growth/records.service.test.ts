import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	FindRecordsOptions,
	RecordsRepository,
} from "../../repositories/growth/records.repository.js";
import {
	createRecord,
	deleteRecord,
	getRecordById,
	getRecords,
	updateRecord,
} from "./records.service.js";

/** モック用の記録データを生成するヘルパー */
const makeRecord = (
	overrides: Partial<{
		id: number;
		child_id: number;
		record_date: string;
		height: string | null;
		weight: string | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	child_id: 1,
	record_date: "2024-06-01",
	height: "75.5",
	weight: "9.8",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<RecordsRepository> = {},
): RecordsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeRecord()),
	create: vi.fn().mockResolvedValue(makeRecord()),
	update: vi.fn().mockResolvedValue(makeRecord()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getRecords
// ----------------------------------------------------------------
describe("getRecords", () => {
	it("Repository から記録一覧を返す", async () => {
		const record = makeRecord();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([record]) });
		const result = await getRecords({}, repo);
		expect(result).toHaveLength(1);
		expect(result[0].child_id).toBe(1);
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getRecords({}, repo);
		expect(result).toEqual([]);
	});

	it("オプションを Repository に渡す", async () => {
		const repo = mockRepo();
		const options: FindRecordsOptions = { childId: 2 };
		await getRecords(options, repo);
		expect(repo.findAll).toHaveBeenCalledWith(options);
	});
});

// ----------------------------------------------------------------
// getRecordById
// ----------------------------------------------------------------
describe("getRecordById", () => {
	it("指定IDの記録を返す", async () => {
		const record = makeRecord({ id: 1 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(record) });
		const result = await getRecordById(1, repo);
		expect(result.id).toBe(1);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getRecordById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createRecord
// ----------------------------------------------------------------
describe("createRecord", () => {
	it("新規作成した記録を返す", async () => {
		const record = makeRecord({ height: "76.0" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(record) });
		const result = await createRecord(
			{
				child_id: 1,
				record_date: new Date("2024-07-01"),
				height: 76.0,
				weight: null,
			},
			repo,
		);
		expect(result.height).toBe("76.0");
	});
});

// ----------------------------------------------------------------
// updateRecord
// ----------------------------------------------------------------
describe("updateRecord", () => {
	it("更新した記録を返す", async () => {
		const record = makeRecord({ height: "77.0" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(record) });
		const result = await updateRecord(
			1,
			{
				child_id: 1,
				record_date: new Date("2024-07-01"),
				height: 77.0,
				weight: null,
			},
			repo,
		);
		expect(result.height).toBe("77.0");
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updateRecord(
				999,
				{
					child_id: 1,
					record_date: new Date("2024-07-01"),
					height: null,
					weight: null,
				},
				repo,
			),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteRecord
// ----------------------------------------------------------------
describe("deleteRecord", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteRecord(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteRecord(999, repo)).rejects.toThrow(NotFoundError);
	});
});
