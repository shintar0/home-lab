import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { DayGenresRepository } from "../../repositories/anniversary/dayGenres.repository.js";
import {
	createAnniversaryDayGenre,
	deleteAnniversaryDayGenre,
	deleteAnniversaryDayGenreByIds,
	getAnniversaryDayGenresByDayId,
} from "./dayGenres.service.js";

const makeDayGenre = (
	overrides: Partial<{
		id: number;
		day_id: number;
		genre_id: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	day_id: 10,
	genre_id: 20,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const mockRepo = (
	overrides: Partial<DayGenresRepository> = {},
): DayGenresRepository => ({
	findByDayId: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeDayGenre()),
	delete: vi.fn().mockResolvedValue(true),
	deleteByIds: vi.fn().mockResolvedValue(true),
	deleteByDayId: vi.fn().mockResolvedValue(undefined),
	...overrides,
});

// ----------------------------------------------------------------
// getAnniversaryDayGenresByDayId
// ----------------------------------------------------------------
describe("getAnniversaryDayGenresByDayId", () => {
	it("指定dayIdに紐づくジャンル一覧を返す", async () => {
		const dg = makeDayGenre({ day_id: 5 });
		const repo = mockRepo({ findByDayId: vi.fn().mockResolvedValue([dg]) });
		const result = await getAnniversaryDayGenresByDayId(5, repo);
		expect(result).toHaveLength(1);
		expect(result[0].day_id).toBe(5);
		expect(repo.findByDayId).toHaveBeenCalledWith(5);
	});

	it("紐づきがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findByDayId: vi.fn().mockResolvedValue([]) });
		const result = await getAnniversaryDayGenresByDayId(99, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createAnniversaryDayGenre
// ----------------------------------------------------------------
describe("createAnniversaryDayGenre", () => {
	it("作成されたDayGenresを返す", async () => {
		const created = makeDayGenre({ day_id: 3, genre_id: 7 });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const result = await createAnniversaryDayGenre(
			{ day_id: 3, genre_id: 7 },
			repo,
		);
		expect(result.day_id).toBe(3);
		expect(result.genre_id).toBe(7);
	});
});

// ----------------------------------------------------------------
// deleteAnniversaryDayGenre
// ----------------------------------------------------------------
describe("deleteAnniversaryDayGenre", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteAnniversaryDayGenre(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteAnniversaryDayGenre(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteAnniversaryDayGenreByIds
// ----------------------------------------------------------------
describe("deleteAnniversaryDayGenreByIds", () => {
	it("dayId/genreId指定で正常に削除できる", async () => {
		const repo = mockRepo({ deleteByIds: vi.fn().mockResolvedValue(true) });
		await expect(
			deleteAnniversaryDayGenreByIds(1, 2, repo),
		).resolves.toBeUndefined();
		expect(repo.deleteByIds).toHaveBeenCalledWith(1, 2);
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ deleteByIds: vi.fn().mockResolvedValue(false) });
		await expect(deleteAnniversaryDayGenreByIds(1, 2, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
