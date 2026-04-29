import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { HolesRepository } from "../../repositories/golf/holes.repository.js";
import type { Holes } from "../../../types/golf.js";
import {
	createHole,
	deleteHole,
	getHoleById,
	getHoles,
	updateHole,
} from "./holes.service.js";

const NOW = new Date("2024-01-01T00:00:00.000Z");

/** テスト用ホールを生成するヘルパー */
const makeHole = (id: number, holeNumber = id): Holes => ({
	id,
	course_id: 1,
	hole_number: holeNumber,
	par: 4,
	yards: null,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<HolesRepository> = {},
): HolesRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeHole(1)),
	update: vi.fn().mockResolvedValue(makeHole(1)),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getHoles
// ----------------------------------------------------------------
describe("getHoles", () => {
	it("ホール一覧を返す", async () => {
		const holes = [makeHole(1), makeHole(2, 2)];
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue(holes) });
		const result = await getHoles(repo);
		expect(result).toHaveLength(2);
	});

	it("0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getHoles(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getHoleById
// ----------------------------------------------------------------
describe("getHoleById", () => {
	it("指定IDのホールを返す", async () => {
		const hole = makeHole(1);
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(hole) });
		const result = await getHoleById(1, repo);
		expect(result.id).toBe(1);
		expect(result.par).toBe(4);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getHoleById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createHole
// ----------------------------------------------------------------
describe("createHole", () => {
	it("作成されたホールを返す", async () => {
		const hole = makeHole(1);
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(hole) });
		const input = { course_id: 1, hole_number: 1, par: 4 };
		const result = await createHole(input, repo);
		expect(result.id).toBe(1);
		expect(repo.create).toHaveBeenCalledWith(input);
	});

	it("yards オプションを渡してホールを作成できる", async () => {
		const hole: Holes = { ...makeHole(1), yards: 350 };
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(hole) });
		const input = { course_id: 1, hole_number: 1, par: 4, yards: 350 };
		const result = await createHole(input, repo);
		expect(result.yards).toBe(350);
	});
});

// ----------------------------------------------------------------
// updateHole
// ----------------------------------------------------------------
describe("updateHole", () => {
	it("更新されたホールを返す", async () => {
		const updated: Holes = { ...makeHole(1), par: 3 };
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const input = { course_id: 1, hole_number: 1, par: 3 };
		const result = await updateHole(1, input, repo);
		expect(result.par).toBe(3);
	});

	it("リポジトリが undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const input = { course_id: 1, hole_number: 1, par: 4 };
		await expect(updateHole(999, input, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteHole
// ----------------------------------------------------------------
describe("deleteHole", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteHole(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteHole(999, repo)).rejects.toThrow(NotFoundError);
	});
});
