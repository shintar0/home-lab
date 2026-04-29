import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaAuthorRepository } from "../../repositories/manga/mangaAuthor.repository.js";
import {
	createMangaAuthor,
	deleteMangaAuthor,
	getMangaAuthors,
} from "./mangaAuthor.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用の作者行データ */
const makeAuthor = (
	overrides: Partial<{
		id: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テスト作者",
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MangaAuthorRepository> = {},
): MangaAuthorRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeAuthor()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMangaAuthors
// ----------------------------------------------------------------
describe("getMangaAuthors", () => {
	it("作者一覧を返す", async () => {
		const author = makeAuthor();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([author]) });
		const result = await getMangaAuthors(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テスト作者");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getMangaAuthors(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createMangaAuthor
// ----------------------------------------------------------------
describe("createMangaAuthor", () => {
	it("作成された作者を返す", async () => {
		const author = makeAuthor({ name: "新規作者" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(author) });
		const result = await createMangaAuthor({ name: "新規作者" }, repo);
		expect(result.name).toBe("新規作者");
		expect(repo.create).toHaveBeenCalledWith({ name: "新規作者" });
	});
});

// ----------------------------------------------------------------
// deleteMangaAuthor
// ----------------------------------------------------------------
describe("deleteMangaAuthor", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMangaAuthor(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMangaAuthor(999, repo)).rejects.toThrow(NotFoundError);
	});
});
