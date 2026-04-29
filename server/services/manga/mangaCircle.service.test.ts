import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaCircleRepository } from "../../repositories/manga/mangaCircle.repository.js";
import {
	createMangaCircle,
	deleteMangaCircle,
	getMangaCircles,
} from "./mangaCircle.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のサークル行データ */
const makeCircle = (
	overrides: Partial<{
		id: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テストサークル",
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MangaCircleRepository> = {},
): MangaCircleRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeCircle()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMangaCircles
// ----------------------------------------------------------------
describe("getMangaCircles", () => {
	it("サークル一覧を返す", async () => {
		const circle = makeCircle();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([circle]) });
		const result = await getMangaCircles(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テストサークル");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getMangaCircles(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createMangaCircle
// ----------------------------------------------------------------
describe("createMangaCircle", () => {
	it("作成されたサークルを返す", async () => {
		const circle = makeCircle({ name: "新規サークル" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(circle) });
		const result = await createMangaCircle({ name: "新規サークル" }, repo);
		expect(result.name).toBe("新規サークル");
		expect(repo.create).toHaveBeenCalledWith({ name: "新規サークル" });
	});
});

// ----------------------------------------------------------------
// deleteMangaCircle
// ----------------------------------------------------------------
describe("deleteMangaCircle", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMangaCircle(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMangaCircle(999, repo)).rejects.toThrow(NotFoundError);
	});
});
