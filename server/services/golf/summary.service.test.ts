import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
	ScoreSumRow,
	SummaryClubRow,
	SummaryCourseRow,
	SummaryRepository,
	SummaryRoundCourseRow,
	SummaryRoundRow,
} from "../../repositories/golf/summary.repository.js";
import { getGolfSummary } from "./summary.service.js";

describe("golf.summary.service", () => {
	let mockRepository: SummaryRepository;

	beforeEach(() => {
		mockRepository = {
			findRoundsBetween: vi.fn(),
			findScoreSumsByRoundIds: vi.fn(),
			findRoundCoursesByRoundIds: vi.fn(),
			findCoursesByIds: vi.fn(),
			findClubsByIds: vi.fn(),
		};
	});

	describe("getGolfSummary", () => {
		it("ラウンドがない場合、nullを含むサマリーを返す", async () => {
			vi.mocked(mockRepository.findRoundsBetween).mockResolvedValue([]);

			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				mockRepository,
			);
			expect(result.best).toBeNull();
			expect(result.latest).toBeNull();
			expect(result.average_strokes).toBeNull();
			expect(result.average_putters).toBeNull();
			expect(result.round_count).toBe(0);
		});

		it("スコアが登録されていないラウンドのみの場合、nullを返す", async () => {
			const mockRounds: SummaryRoundRow[] = [{ id: 1, played_at: new Date() }];
			vi.mocked(mockRepository.findRoundsBetween).mockResolvedValue(mockRounds);
			vi.mocked(mockRepository.findScoreSumsByRoundIds).mockResolvedValue([]);

			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				mockRepository,
			);
			expect(result.best).toBeNull();
			expect(result.latest).toBeNull();
			expect(result.round_count).toBe(0);
		});

		it("1ラウンドのスコアがある場合、正しくサマリーを返す", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const mockRounds: SummaryRoundRow[] = [{ id: 1, played_at: playedAt }];
			const mockScores: ScoreSumRow[] = [
				{ round_id: 1, total_strokes: 45, total_putters: 18 },
			];
			const mockRoundCourses: SummaryRoundCourseRow[] = [
				{ round_id: 1, course_id: 10, order: 1 },
			];
			const mockCourses: SummaryCourseRow[] = [
				{ id: 10, name: "Test Course", club_id: 100 },
			];
			const mockClubs: SummaryClubRow[] = [{ id: 100, name: "Test Club" }];

			vi.mocked(mockRepository.findRoundsBetween).mockResolvedValue(mockRounds);
			vi.mocked(mockRepository.findScoreSumsByRoundIds).mockResolvedValue(
				mockScores,
			);
			vi.mocked(mockRepository.findRoundCoursesByRoundIds).mockResolvedValue(
				mockRoundCourses,
			);
			vi.mocked(mockRepository.findCoursesByIds).mockResolvedValue(mockCourses);
			vi.mocked(mockRepository.findClubsByIds).mockResolvedValue(mockClubs);

			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				mockRepository,
			);
			expect(result.best).not.toBeNull();
			expect(result.best?.total_strokes).toBe(45);
			expect(result.best?.total_putters).toBe(18);
			expect(result.best?.club_name).toBe("Test Club");
			expect(result.best?.course_names).toBe("Test Course");
			expect(result.latest).not.toBeNull();
			expect(result.latest?.total_strokes).toBe(45);
			expect(result.latest?.total_putters).toBe(18);
			expect(result.average_strokes).toBe(45);
			expect(result.average_putters).toBe(18);
			expect(result.round_count).toBe(1);
		});

		it("複数ラウンドがある場合、ベストスコアと平均を正しく計算する", async () => {
			const mockRounds: SummaryRoundRow[] = [
				{ id: 1, played_at: new Date("2025-01-01T09:00:00Z") },
				{ id: 2, played_at: new Date("2025-02-01T09:00:00Z") },
			];
			const mockScores: ScoreSumRow[] = [
				{ round_id: 1, total_strokes: 36, total_putters: 18 },
				{ round_id: 2, total_strokes: 54, total_putters: 27 },
			];
			const mockRoundCourses: SummaryRoundCourseRow[] = [
				{ round_id: 1, course_id: 10, order: 1 },
				{ round_id: 2, course_id: 10, order: 1 },
			];
			const mockCourses: SummaryCourseRow[] = [
				{ id: 10, name: "Test Course", club_id: 100 },
			];
			const mockClubs: SummaryClubRow[] = [{ id: 100, name: "Test Club" }];

			vi.mocked(mockRepository.findRoundsBetween).mockResolvedValue(mockRounds);
			vi.mocked(mockRepository.findScoreSumsByRoundIds).mockResolvedValue(
				mockScores,
			);
			vi.mocked(mockRepository.findRoundCoursesByRoundIds).mockResolvedValue(
				mockRoundCourses,
			);
			vi.mocked(mockRepository.findCoursesByIds).mockResolvedValue(mockCourses);
			vi.mocked(mockRepository.findClubsByIds).mockResolvedValue(mockClubs);

			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				mockRepository,
			);

			expect(result.best?.total_strokes).toBe(36);
			expect(result.best?.total_putters).toBe(18);
			expect(result.latest?.total_strokes).toBe(54);
			expect(result.latest?.total_putters).toBe(27);
			expect(result.average_strokes).toBe(45);
			expect(result.average_putters).toBe(22.5);
			expect(result.round_count).toBe(2);
		});

		it("期間で絞り込みができる", async () => {
			// 範囲外（2月）のクエリ
			vi.mocked(mockRepository.findRoundsBetween).mockResolvedValueOnce([]);

			const result1 = await getGolfSummary(
				"2025-02-01",
				"2025-02-28",
				mockRepository,
			);
			expect(result1.round_count).toBe(0);

			// 1月の範囲内
			const mockRounds: SummaryRoundRow[] = [
				{ id: 1, played_at: new Date("2025-01-15T09:00:00Z") },
			];
			const mockScores: ScoreSumRow[] = [
				{ round_id: 1, total_strokes: 36, total_putters: 18 },
			];
			const mockRoundCourses: SummaryRoundCourseRow[] = [
				{ round_id: 1, course_id: 10, order: 1 },
			];
			const mockCourses: SummaryCourseRow[] = [
				{ id: 10, name: "Test Course", club_id: 100 },
			];
			const mockClubs: SummaryClubRow[] = [{ id: 100, name: "Test Club" }];

			vi.mocked(mockRepository.findRoundsBetween).mockResolvedValueOnce(
				mockRounds,
			);
			vi.mocked(mockRepository.findScoreSumsByRoundIds).mockResolvedValueOnce(
				mockScores,
			);
			vi.mocked(
				mockRepository.findRoundCoursesByRoundIds,
			).mockResolvedValueOnce(mockRoundCourses);
			vi.mocked(mockRepository.findCoursesByIds).mockResolvedValueOnce(
				mockCourses,
			);
			vi.mocked(mockRepository.findClubsByIds).mockResolvedValueOnce(mockClubs);

			const result2 = await getGolfSummary(
				"2025-01-01",
				"2025-01-31",
				mockRepository,
			);
			expect(result2.round_count).toBe(1);
			expect(result2.best?.total_strokes).toBe(36);
		});
	});
});
