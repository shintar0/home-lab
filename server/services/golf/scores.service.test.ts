import { describe, expect, it, vi } from "vitest";
import type { Scores } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ScoresRepository } from "../../repositories/golf/scores.repository.js";
import {
	createScore,
	deleteScore,
	getScoreById,
	getScores,
	updateScore,
} from "./scores.service.js";

const NOW = new Date("2024-01-01T00:00:00.000Z");

/** テスト用スコアを生成するヘルパー */
const makeScore = (id: number): Scores => ({
	id,
	round_id: 1,
	hole_id: 1,
	strokes: 4,
	putters: 2,
	tee_shot_club: null,
	tee_shot_direction: null,
	tee_shot_result: null,
	ob: null,
	bunker: null,
	penalty: null,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<ScoresRepository> = {},
): ScoresRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeScore(1)),
	update: vi.fn().mockResolvedValue(makeScore(1)),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getScores
// ----------------------------------------------------------------
describe("getScores", () => {
	it("スコア一覧を返す", async () => {
		const scores = [makeScore(1), makeScore(2)];
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue(scores) });
		const result = await getScores(repo);
		expect(result).toHaveLength(2);
	});

	it("0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getScores(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getScoreById
// ----------------------------------------------------------------
describe("getScoreById", () => {
	it("指定IDのスコアを返す", async () => {
		const score = makeScore(1);
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(score) });
		const result = await getScoreById(1, repo);
		expect(result.id).toBe(1);
		expect(result.strokes).toBe(4);
		expect(result.putters).toBe(2);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getScoreById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createScore
// ----------------------------------------------------------------
describe("createScore", () => {
	it("作成されたスコアを返す", async () => {
		const score = makeScore(1);
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(score) });
		const input = { round_id: 1, hole_id: 1, strokes: 4, putters: 2 };
		const result = await createScore(input, repo);
		expect(result.id).toBe(1);
		expect(repo.create).toHaveBeenCalledWith(input);
	});

	it("オプション項目付きのスコアを作成できる", async () => {
		const score: Scores = {
			...makeScore(1),
			tee_shot_club: "ドライバー",
			tee_shot_direction: "FW",
			ob: 1,
			bunker: 0,
			penalty: 0,
		};
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(score) });
		const input = {
			round_id: 1,
			hole_id: 1,
			strokes: 5,
			putters: 2,
			tee_shot_club: "ドライバー",
			tee_shot_direction: "FW",
			ob: 1,
			bunker: 0,
			penalty: 0,
		};
		const result = await createScore(input, repo);
		expect(result.tee_shot_club).toBe("ドライバー");
		expect(result.ob).toBe(1);
	});
});

// ----------------------------------------------------------------
// updateScore
// ----------------------------------------------------------------
describe("updateScore", () => {
	it("更新されたスコアを返す", async () => {
		const updated: Scores = { ...makeScore(1), strokes: 3, putters: 1 };
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const input = { round_id: 1, hole_id: 1, strokes: 3, putters: 1 };
		const result = await updateScore(1, input, repo);
		expect(result.strokes).toBe(3);
		expect(result.putters).toBe(1);
	});

	it("リポジトリが undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const input = { round_id: 1, hole_id: 1, strokes: 4, putters: 2 };
		await expect(updateScore(999, input, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteScore
// ----------------------------------------------------------------
describe("deleteScore", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteScore(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteScore(999, repo)).rejects.toThrow(NotFoundError);
	});
});
