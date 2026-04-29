import { describe, expect, it, vi } from "vitest";
import type { Companion, Rounds } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	RoundCourseInfoRow,
	RoundCourseRow,
	RoundScoreInfoRow,
	RoundScoreSumRow,
	RoundsRepository,
} from "../../repositories/golf/rounds.repository.js";
import {
	createRound,
	deleteRound,
	getRoundById,
	getRounds,
	updateRound,
} from "./rounds.service.js";

const NOW = new Date("2024-06-01T00:00:00.000Z");

/** テスト用ラウンドを生成するヘルパー */
const makeRound = (id: number): Rounds => ({
	id,
	played_at: NOW,
	created_at: NOW,
	updated_at: NOW,
});

/** テスト用ラウンドコース行を生成するヘルパー */
const makeRoundCourse = (
	roundId: number,
	courseId: number,
	order = 1,
): RoundCourseRow => ({
	round_id: roundId,
	course_id: courseId,
	order,
});

/** テスト用スコア合計行を生成するヘルパー */
const makeScoreSum = (roundId: number): RoundScoreSumRow => ({
	round_id: roundId,
	total_score: 90,
	total_putters: 36,
});

/** テスト用コース情報行を生成するヘルパー */
const makeCourseInfo = (courseId: number): RoundCourseInfoRow => ({
	course_id: courseId,
	course_name: `コース${courseId}`,
	club_id: 100,
	club_name: "テストクラブ",
});

/** テスト用スコア情報行を生成するヘルパー */
const makeScoreInfo = (
	courseId: number,
	holeNumber: number,
): RoundScoreInfoRow => ({
	hole_id: holeNumber,
	hole_number: holeNumber,
	par: 4,
	yards: null,
	strokes: 5,
	putters: 2,
	tee_shot_club: null,
	tee_shot_direction: null,
	tee_shot_result: null,
	ob: null,
	bunker: null,
	penalty: null,
	course_id: courseId,
});

/** テスト用同伴者を生成するヘルパー */
const makeCompanion = (id: number): Companion => ({
	id,
	name: `同伴者${id}`,
	icon: null,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<RoundsRepository> = {},
): RoundsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findAllRoundCourses: vi.fn().mockResolvedValue([]),
	findScoreSumsByRoundIds: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	findCourseInfosByRoundId: vi.fn().mockResolvedValue([]),
	findScoreInfosByRoundId: vi.fn().mockResolvedValue([]),
	findCompanionsByRoundId: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeRound(1)),
	createRoundCourses: vi.fn().mockResolvedValue(undefined),
	update: vi.fn().mockResolvedValue(makeRound(1)),
	deleteRoundCoursesByRoundId: vi.fn().mockResolvedValue(undefined),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getRounds
// ----------------------------------------------------------------
describe("getRounds", () => {
	it("ラウンドが0件の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getRounds(repo);
		expect(result).toEqual([]);
	});

	it("コース情報とスコア合計が結合されたラウンド一覧を返す", async () => {
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([makeRound(1), makeRound(2)]),
			findAllRoundCourses: vi
				.fn()
				.mockResolvedValue([
					makeRoundCourse(1, 10, 1),
					makeRoundCourse(1, 20, 2),
					makeRoundCourse(2, 30, 1),
				]),
			findScoreSumsByRoundIds: vi
				.fn()
				.mockResolvedValue([makeScoreSum(1), makeScoreSum(2)]),
		});
		const result = await getRounds(repo);
		expect(result).toHaveLength(2);
		// course_ids は order 順に並ぶ
		expect(result[0].course_ids).toEqual([10, 20]);
		expect(result[1].course_ids).toEqual([30]);
		expect(result[0].total_score).toBe(90);
	});

	it("スコアがないラウンドは total_score / total_putters が null になる", async () => {
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([makeRound(1)]),
			findAllRoundCourses: vi.fn().mockResolvedValue([]),
			findScoreSumsByRoundIds: vi.fn().mockResolvedValue([]),
		});
		const result = await getRounds(repo);
		expect(result[0].total_score).toBeNull();
		expect(result[0].total_putters).toBeNull();
	});

	it("findScoreSumsByRoundIds が正しいIDリストで呼ばれる", async () => {
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([makeRound(1), makeRound(2)]),
			findAllRoundCourses: vi.fn().mockResolvedValue([]),
			findScoreSumsByRoundIds: vi.fn().mockResolvedValue([]),
		});
		await getRounds(repo);
		expect(repo.findScoreSumsByRoundIds).toHaveBeenCalledWith([1, 2]);
	});
});

// ----------------------------------------------------------------
// getRoundById
// ----------------------------------------------------------------
describe("getRoundById", () => {
	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getRoundById(999, repo)).rejects.toThrow(NotFoundError);
	});

	it("コースが0件の場合は空コースで返す", async () => {
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(makeRound(1)),
			findCourseInfosByRoundId: vi.fn().mockResolvedValue([]),
			findCompanionsByRoundId: vi.fn().mockResolvedValue([makeCompanion(1)]),
		});
		const result = await getRoundById(1, repo);
		expect(result.id).toBe(1);
		expect(result.courses).toEqual([]);
		expect(result.companions).toHaveLength(1);
		// コースがない場合はダミークラブ情報を返す
		expect(result.club.id).toBe(0);
		expect(result.club.name).toBe("Unknown");
	});

	it("コースとスコアが正しく結合されたラウンド詳細を返す", async () => {
		const courseInfo = makeCourseInfo(10);
		const scoreInfo = makeScoreInfo(10, 1);
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(makeRound(1)),
			findCourseInfosByRoundId: vi.fn().mockResolvedValue([courseInfo]),
			findScoreInfosByRoundId: vi.fn().mockResolvedValue([scoreInfo]),
			findCompanionsByRoundId: vi.fn().mockResolvedValue([]),
		});
		const result = await getRoundById(1, repo);
		expect(result.id).toBe(1);
		expect(result.club.name).toBe("テストクラブ");
		expect(result.courses).toHaveLength(1);
		expect(result.courses[0].name).toBe("コース10");
		expect(result.courses[0].holes).toHaveLength(1);
		expect(result.courses[0].holes[0].strokes).toBe(5);
	});

	it("複数コースのスコアが課題IDで正しく振り分けられる", async () => {
		const courseInfos = [makeCourseInfo(10), makeCourseInfo(20)];
		const scoreInfos = [
			makeScoreInfo(10, 1),
			makeScoreInfo(10, 2),
			makeScoreInfo(20, 1),
		];
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(makeRound(1)),
			findCourseInfosByRoundId: vi.fn().mockResolvedValue(courseInfos),
			findScoreInfosByRoundId: vi.fn().mockResolvedValue(scoreInfos),
			findCompanionsByRoundId: vi.fn().mockResolvedValue([]),
		});
		const result = await getRoundById(1, repo);
		expect(result.courses[0].holes).toHaveLength(2);
		expect(result.courses[1].holes).toHaveLength(1);
	});
});

// ----------------------------------------------------------------
// createRound
// ----------------------------------------------------------------
describe("createRound", () => {
	it("作成されたラウンドをコース情報付きで返す", async () => {
		const round = makeRound(1);
		const repo = mockRepo({
			create: vi.fn().mockResolvedValue(round),
			createRoundCourses: vi.fn().mockResolvedValue(undefined),
		});
		const result = await createRound(
			{ played_at: NOW, course_ids: [10, 20] },
			repo,
		);
		expect(result.id).toBe(1);
		expect(result.course_ids).toEqual([10, 20]);
		expect(result.total_score).toBeNull();
	});

	it("createRoundCourses が正しい値で呼ばれる", async () => {
		const repo = mockRepo({
			create: vi.fn().mockResolvedValue(makeRound(1)),
			createRoundCourses: vi.fn().mockResolvedValue(undefined),
		});
		await createRound({ played_at: NOW, course_ids: [10, 20] }, repo);
		expect(repo.createRoundCourses).toHaveBeenCalledWith([
			{ round_id: 1, course_id: 10, order: 1 },
			{ round_id: 1, course_id: 20, order: 2 },
		]);
	});
});

// ----------------------------------------------------------------
// updateRound
// ----------------------------------------------------------------
describe("updateRound", () => {
	it("更新されたラウンドをコース情報付きで返す", async () => {
		const updated = makeRound(1);
		const repo = mockRepo({
			update: vi.fn().mockResolvedValue(updated),
			deleteRoundCoursesByRoundId: vi.fn().mockResolvedValue(undefined),
			createRoundCourses: vi.fn().mockResolvedValue(undefined),
		});
		const result = await updateRound(
			1,
			{ played_at: NOW, course_ids: [30] },
			repo,
		);
		expect(result.id).toBe(1);
		expect(result.course_ids).toEqual([30]);
	});

	it("既存のコース情報が削除されてから再作成される", async () => {
		const repo = mockRepo({
			update: vi.fn().mockResolvedValue(makeRound(1)),
			deleteRoundCoursesByRoundId: vi.fn().mockResolvedValue(undefined),
			createRoundCourses: vi.fn().mockResolvedValue(undefined),
		});
		await updateRound(1, { played_at: NOW, course_ids: [30] }, repo);
		expect(repo.deleteRoundCoursesByRoundId).toHaveBeenCalledWith(1);
		expect(repo.createRoundCourses).toHaveBeenCalledWith([
			{ round_id: 1, course_id: 30, order: 1 },
		]);
	});

	it("リポジトリが undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updateRound(999, { played_at: NOW, course_ids: [] }, repo),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteRound
// ----------------------------------------------------------------
describe("deleteRound", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteRound(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteRound(999, repo)).rejects.toThrow(NotFoundError);
	});
});
