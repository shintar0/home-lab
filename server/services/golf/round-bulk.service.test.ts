import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RoundBulkRepository } from "../../repositories/golf/roundBulk.repository.js";
import {
	createRoundBulk,
	deleteRoundBulk,
	updateRoundBulk,
} from "./round-bulk.service.js";

describe("golf.round-bulk.service", () => {
	let mockRepository: RoundBulkRepository;

	beforeEach(() => {
		mockRepository = {
			findClubById: vi.fn(),
			createClub: vi.fn(),
			findCourseById: vi.fn(),
			createCourse: vi.fn(),
			createHoles: vi.fn(),
			updateHoleParByNumber: vi.fn(),
			findRoundById: vi.fn(),
			createRound: vi.fn(),
			createRoundCourses: vi.fn(),
			createScores: vi.fn(),
			updateRound: vi.fn(),
			deleteRoundCoursesByRoundId: vi.fn(),
			deleteScoresByRoundId: vi.fn(),
			deleteRound: vi.fn(),
		};
	});

	describe("createRoundBulk", () => {
		it("既存のゴルフ場・コースを使ってラウンドを作成できる", async () => {
			const existingClubId = 1;
			const existingCourseId = 10;
			const newRoundId = 100;

			vi.mocked(mockRepository.findClubById).mockResolvedValue({
				id: existingClubId,
			});
			vi.mocked(mockRepository.findCourseById).mockResolvedValue({
				id: existingCourseId,
			});
			vi.mocked(mockRepository.createRound).mockResolvedValue({
				id: newRoundId,
				played_at: new Date("2025-01-01T09:00:00Z"),
			});
			vi.mocked(mockRepository.createRoundCourses).mockResolvedValue(undefined);

			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
				},
				mockRepository,
			);

			expect(result.round_id).toBe(newRoundId);
			expect(result.club_id).toBe(existingClubId);
			expect(result.course_ids).toEqual([existingCourseId]);
			expect(result.score_ids).toEqual([]);
		});

		it("新規ゴルフ場・コースを作成してラウンドを作成できる", async () => {
			const newClubId = 2;
			const newCourseId = 11;
			const newRoundId = 101;

			vi.mocked(mockRepository.createClub).mockResolvedValue({
				id: newClubId,
			});
			vi.mocked(mockRepository.createCourse).mockResolvedValue({
				id: newCourseId,
			});
			vi.mocked(mockRepository.createHoles).mockResolvedValue(undefined);
			vi.mocked(mockRepository.createRound).mockResolvedValue({
				id: newRoundId,
				played_at: new Date("2025-01-01T09:00:00Z"),
			});
			vi.mocked(mockRepository.createRoundCourses).mockResolvedValue(undefined);

			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: {
						type: "new",
						name: "New Club",
						address: "Test Address",
					},
					courses: [
						{
							type: "new",
							name: "New Course",
							hole_count: 9,
							holes: Array.from({ length: 9 }, (_, i) => ({
								hole_number: i + 1,
								par: 4,
							})),
						},
					],
				},
				mockRepository,
			);

			expect(result.round_id).toBe(newRoundId);
			expect(result.club_id).toBe(newClubId);
			expect(result.course_ids.length).toBe(1);
			expect(result.course_ids[0]).toBe(newCourseId);
		});

		it("スコア付きでラウンドを作成できる", async () => {
			const existingClubId = 1;
			const existingCourseId = 10;
			const newRoundId = 102;
			const existingHoleIds = Array.from({ length: 9 }, (_, i) => i + 1);
			const scoreIds = [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009];

			vi.mocked(mockRepository.findClubById).mockResolvedValue({
				id: existingClubId,
			});
			vi.mocked(mockRepository.findCourseById).mockResolvedValue({
				id: existingCourseId,
			});
			vi.mocked(mockRepository.createRound).mockResolvedValue({
				id: newRoundId,
				played_at: new Date("2025-01-01T09:00:00Z"),
			});
			vi.mocked(mockRepository.createRoundCourses).mockResolvedValue(undefined);
			vi.mocked(mockRepository.createScores).mockResolvedValue(
				scoreIds.map((id) => ({ id })),
			);

			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
					scores: existingHoleIds.map((holeId) => ({
						hole_id: holeId,
						strokes: 5,
						putters: 2,
					})),
				},
				mockRepository,
			);

			expect(result.score_ids.length).toBe(9);
			expect(result.score_ids).toEqual(scoreIds);
		});

		it("2コースでラウンドを作成できる", async () => {
			const existingClubId = 1;
			const existingCourseId = 10;
			const existingCourseId2 = 20;
			const newRoundId = 103;

			vi.mocked(mockRepository.findClubById).mockResolvedValue({
				id: existingClubId,
			});
			vi.mocked(mockRepository.findCourseById)
				.mockResolvedValueOnce({ id: existingCourseId })
				.mockResolvedValueOnce({ id: existingCourseId2 });
			vi.mocked(mockRepository.createRound).mockResolvedValue({
				id: newRoundId,
				played_at: new Date("2025-01-01T09:00:00Z"),
			});
			vi.mocked(mockRepository.createRoundCourses).mockResolvedValue(undefined);

			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [
						{ type: "existing", course_id: existingCourseId },
						{ type: "existing", course_id: existingCourseId2 },
					],
				},
				mockRepository,
			);

			expect(result.course_ids.length).toBe(2);
			expect(result.course_ids).toEqual([existingCourseId, existingCourseId2]);
		});

		it("存在しないclub_idを指定するとNotFoundErrorをスローする", async () => {
			vi.mocked(mockRepository.findClubById).mockResolvedValue(undefined);

			await expect(
				createRoundBulk(
					{
						played_at: new Date("2025-01-01T09:00:00Z"),
						club: { type: "existing", club_id: 99999 },
						courses: [{ type: "existing", course_id: 10 }],
					},
					mockRepository,
				),
			).rejects.toThrow("Club with ID 99999 not found.");
		});

		it("存在しないcourse_idを指定するとNotFoundErrorをスローする", async () => {
			const existingClubId = 1;

			vi.mocked(mockRepository.findClubById).mockResolvedValue({
				id: existingClubId,
			});
			vi.mocked(mockRepository.findCourseById).mockResolvedValue(undefined);

			await expect(
				createRoundBulk(
					{
						played_at: new Date("2025-01-01T09:00:00Z"),
						club: { type: "existing", club_id: existingClubId },
						courses: [{ type: "existing", course_id: 99999 }],
					},
					mockRepository,
				),
			).rejects.toThrow("Course with ID 99999 not found.");
		});
	});

	describe("updateRoundBulk", () => {
		it("既存ラウンドを別コース・スコア付きで更新できる", async () => {
			const existingClubId = 1;
			const secondCourseId = 20;
			const roundId = 100;
			const existingHoleIds = Array.from({ length: 9 }, (_, i) => i + 1);
			const scoreIds = [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009];

			vi.mocked(mockRepository.findRoundById).mockResolvedValue({
				id: roundId,
			});
			vi.mocked(mockRepository.findClubById).mockResolvedValue({
				id: existingClubId,
			});
			vi.mocked(mockRepository.findCourseById).mockResolvedValue({
				id: secondCourseId,
			});
			vi.mocked(mockRepository.updateRound).mockResolvedValue({
				id: roundId,
				played_at: new Date("2025-02-01T09:00:00Z"),
			});
			vi.mocked(mockRepository.deleteRoundCoursesByRoundId).mockResolvedValue(
				undefined,
			);
			vi.mocked(mockRepository.createRoundCourses).mockResolvedValue(undefined);
			vi.mocked(mockRepository.deleteScoresByRoundId).mockResolvedValue(
				undefined,
			);
			vi.mocked(mockRepository.createScores).mockResolvedValue(
				scoreIds.map((id) => ({ id })),
			);

			const result = await updateRoundBulk(
				roundId,
				{
					played_at: new Date("2025-02-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: secondCourseId }],
					scores: existingHoleIds.map((hole) => ({
						hole_id: hole,
						strokes: 5,
						putters: 2,
					})),
				},
				mockRepository,
			);

			expect(result.round_id).toBe(roundId);
			expect(result.course_ids).toEqual([secondCourseId]);
			expect(result.score_ids.length).toBe(9);
		});

		it("存在しないラウンドIDはNotFoundErrorを返す", async () => {
			const existingClubId = 1;
			const existingCourseId = 10;

			vi.mocked(mockRepository.findRoundById).mockResolvedValue(undefined);

			await expect(
				updateRoundBulk(
					99999,
					{
						played_at: new Date("2025-02-01T09:00:00Z"),
						club: { type: "existing", club_id: existingClubId },
						courses: [{ type: "existing", course_id: existingCourseId }],
					},
					mockRepository,
				),
			).rejects.toThrow("Round with ID 99999 not found.");
		});
	});

	describe("deleteRoundBulk", () => {
		it("ラウンドを紐付けごと削除できる", async () => {
			const roundId = 100;

			vi.mocked(mockRepository.findRoundById).mockResolvedValue({
				id: roundId,
			});
			vi.mocked(mockRepository.deleteScoresByRoundId).mockResolvedValue(
				undefined,
			);
			vi.mocked(mockRepository.deleteRoundCoursesByRoundId).mockResolvedValue(
				undefined,
			);
			vi.mocked(mockRepository.deleteRound).mockResolvedValue(undefined);

			await deleteRoundBulk(roundId, mockRepository);

			expect(vi.mocked(mockRepository.findRoundById)).toHaveBeenCalledWith(
				roundId,
			);
			expect(
				vi.mocked(mockRepository.deleteScoresByRoundId),
			).toHaveBeenCalledWith(roundId);
			expect(
				vi.mocked(mockRepository.deleteRoundCoursesByRoundId),
			).toHaveBeenCalledWith(roundId);
			expect(vi.mocked(mockRepository.deleteRound)).toHaveBeenCalledWith(
				roundId,
			);
		});

		it("存在しないラウンドIDはNotFoundErrorを返す", async () => {
			vi.mocked(mockRepository.findRoundById).mockResolvedValue(undefined);

			await expect(deleteRoundBulk(99999, mockRepository)).rejects.toThrow(
				"Round with ID 99999 not found.",
			);
		});
	});
});
