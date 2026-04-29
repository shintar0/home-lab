import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { GenresRepository } from "../../repositories/anniversary/genres.repository.js";
import {
	createAnniversaryGenre,
	deleteAnniversaryGenre,
	getAnniversaryGenreById,
	getAnniversaryGenres,
	updateAnniversaryGenre,
} from "./genres.service.js";

const makeGenre = (
	overrides: Partial<{
		id: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テストジャンル",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const mockRepo = (
	overrides: Partial<GenresRepository> = {},
): GenresRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeGenre()),
	create: vi.fn().mockResolvedValue(makeGenre()),
	update: vi.fn().mockResolvedValue(makeGenre()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getAnniversaryGenres
// ----------------------------------------------------------------
describe("getAnniversaryGenres", () => {
	it("全ジャンルの配列を返す", async () => {
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([makeGenre({ name: "家族" })]),
		});
		const result = await getAnniversaryGenres(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("家族");
	});

	it("登録なしの場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getAnniversaryGenres(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getAnniversaryGenreById
// ----------------------------------------------------------------
describe("getAnniversaryGenreById", () => {
	it("指定IDのジャンルを返す", async () => {
		const genre = makeGenre({ id: 5, name: "旅行" });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(genre) });
		const result = await getAnniversaryGenreById(5, repo);
		expect(result.id).toBe(5);
		expect(result.name).toBe("旅行");
	});

	it("見つからない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getAnniversaryGenreById(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// createAnniversaryGenre
// ----------------------------------------------------------------
describe("createAnniversaryGenre", () => {
	it("作成されたジャンルを返す", async () => {
		const created = makeGenre({ name: "記念日" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const result = await createAnniversaryGenre({ name: "記念日" }, repo);
		expect(result.name).toBe("記念日");
		expect(repo.create).toHaveBeenCalledWith({ name: "記念日" });
	});
});

// ----------------------------------------------------------------
// updateAnniversaryGenre
// ----------------------------------------------------------------
describe("updateAnniversaryGenre", () => {
	it("更新されたジャンルを返す", async () => {
		const updated = makeGenre({ id: 2, name: "更新ジャンル" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const result = await updateAnniversaryGenre(
			2,
			{ name: "更新ジャンル" },
			repo,
		);
		expect(result.name).toBe("更新ジャンル");
		expect(repo.update).toHaveBeenCalledWith(2, { name: "更新ジャンル" });
	});

	it("Repositoryがundefinedを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updateAnniversaryGenre(999, { name: "x" }, repo),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteAnniversaryGenre
// ----------------------------------------------------------------
describe("deleteAnniversaryGenre", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteAnniversaryGenre(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteAnniversaryGenre(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
