import { describe, expect, it, vi } from "vitest";
import { ACHIEVEMENT_CATEGORIES } from "../../const/golf/achievement-categories.js";
import type {
	AchievementsRepository,
	AchievementsRoundRow,
} from "../../repositories/golf/achievements.repository.js";
import { getAchievements } from "./achievements.service.js";

/** モックリポジトリのデフォルト（全て空）を生成するヘルパー */
const mockRepo = (
	overrides: Partial<AchievementsRepository> = {},
): AchievementsRepository => ({
	findAllRounds: vi.fn().mockResolvedValue([]),
	findRoundCoursesByRoundIds: vi.fn().mockResolvedValue([]),
	findCoursesByIds: vi.fn().mockResolvedValue([]),
	findClubsByIds: vi.fn().mockResolvedValue([]),
	findScoreRowsByRoundIds: vi.fn().mockResolvedValue([]),
	...overrides,
});

/** テスト用ラウンドデータを生成するヘルパー */
const makeRound = (
	id: number,
	played_at = new Date("2024-06-01"),
): AchievementsRoundRow => ({
	id,
	played_at,
});

describe("getAchievements", () => {
	describe("ラウンドデータが0件の場合", () => {
		it("ACHIEVEMENT_CATEGORIES と同数のカテゴリを返す", async () => {
			const repo = mockRepo();
			const result = await getAchievements(repo);
			expect(result.categories).toHaveLength(ACHIEVEMENT_CATEGORIES.length);
		});

		it("全アイテムが未達成（achieved_at が null）で返る", async () => {
			const repo = mockRepo();
			const result = await getAchievements(repo);
			for (const category of result.categories) {
				for (const item of category.items) {
					expect(item.achieved_at).toBeNull();
					expect(item.round_id).toBeNull();
					expect(item.club_name).toBeNull();
					expect(item.course_names).toBeNull();
				}
			}
		});

		it("findRoundCoursesByRoundIds は呼ばれない", async () => {
			const repo = mockRepo();
			await getAchievements(repo);
			expect(repo.findRoundCoursesByRoundIds).not.toHaveBeenCalled();
		});
	});

	describe("ラウンドはあるがスコアデータが0件の場合", () => {
		it("全アイテムが未達成で返る", async () => {
			const repo = mockRepo({
				findAllRounds: vi.fn().mockResolvedValue([makeRound(1)]),
				findRoundCoursesByRoundIds: vi
					.fn()
					.mockResolvedValue([{ round_id: 1, course_id: 10, order: 1 }]),
				findCoursesByIds: vi
					.fn()
					.mockResolvedValue([{ id: 10, name: "テストコース", club_id: 100 }]),
				findClubsByIds: vi
					.fn()
					.mockResolvedValue([{ id: 100, name: "テストクラブ" }]),
				// スコアなし
				findScoreRowsByRoundIds: vi.fn().mockResolvedValue([]),
			});
			const result = await getAchievements(repo);
			for (const category of result.categories) {
				for (const item of category.items) {
					expect(item.achieved_at).toBeNull();
				}
			}
		});

		it("findScoreRowsByRoundIds が正しいラウンドIDで呼ばれる", async () => {
			const repo = mockRepo({
				findAllRounds: vi.fn().mockResolvedValue([makeRound(1), makeRound(2)]),
				findRoundCoursesByRoundIds: vi.fn().mockResolvedValue([]),
				findCoursesByIds: vi.fn().mockResolvedValue([]),
				findClubsByIds: vi.fn().mockResolvedValue([]),
				findScoreRowsByRoundIds: vi.fn().mockResolvedValue([]),
			});
			await getAchievements(repo);
			expect(repo.findScoreRowsByRoundIds).toHaveBeenCalledWith([1, 2]);
		});
	});

	describe("スコアデータがある場合", () => {
		it("全 repo メソッドが順番に呼ばれる", async () => {
			const repo = mockRepo({
				findAllRounds: vi.fn().mockResolvedValue([makeRound(1)]),
				findRoundCoursesByRoundIds: vi
					.fn()
					.mockResolvedValue([{ round_id: 1, course_id: 10, order: 1 }]),
				findCoursesByIds: vi
					.fn()
					.mockResolvedValue([{ id: 10, name: "テストコース", club_id: 100 }]),
				findClubsByIds: vi
					.fn()
					.mockResolvedValue([{ id: 100, name: "テストクラブ" }]),
				findScoreRowsByRoundIds: vi
					.fn()
					.mockResolvedValue([
						{ round_id: 1, strokes: 4, putters: 2, par: 4, hole_number: 1 },
					]),
			});
			const result = await getAchievements(repo);
			expect(repo.findAllRounds).toHaveBeenCalledOnce();
			expect(repo.findRoundCoursesByRoundIds).toHaveBeenCalledWith([1]);
			expect(repo.findCoursesByIds).toHaveBeenCalledWith([10]);
			expect(repo.findClubsByIds).toHaveBeenCalledWith([100]);
			expect(repo.findScoreRowsByRoundIds).toHaveBeenCalledWith([1]);
			// カテゴリは返る
			expect(result.categories).toHaveLength(ACHIEVEMENT_CATEGORIES.length);
		});

		it("ホールインワンのスコアデータで該当実績が達成済みになる", async () => {
			// ホールインワン: par=3, strokes=1
			const repo = mockRepo({
				findAllRounds: vi
					.fn()
					.mockResolvedValue([makeRound(1, new Date("2024-06-01"))]),
				findRoundCoursesByRoundIds: vi
					.fn()
					.mockResolvedValue([{ round_id: 1, course_id: 10, order: 1 }]),
				findCoursesByIds: vi
					.fn()
					.mockResolvedValue([{ id: 10, name: "テストコース", club_id: 100 }]),
				findClubsByIds: vi
					.fn()
					.mockResolvedValue([{ id: 100, name: "テストクラブ" }]),
				findScoreRowsByRoundIds: vi
					.fn()
					.mockResolvedValue([
						{ round_id: 1, strokes: 1, putters: 1, par: 3, hole_number: 1 },
					]),
			});
			const result = await getAchievements(repo);
			// ホールカテゴリの hole-hole-in-one アイテムが達成されていることを確認
			const holeCategory = result.categories.find((c) => c.id === "hole");
			const hio = holeCategory?.items.find((i) => i.id === "hole-hole-in-one");
			expect(hio?.achieved_at).not.toBeNull();
			expect(hio?.club_name).toBe("テストクラブ");
			expect(hio?.course_names).toBe("テストコース");
		});
	});
});
