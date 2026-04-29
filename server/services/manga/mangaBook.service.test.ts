import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaBookRepository } from "../../repositories/manga/mangaBook.repository.js";
import {
	createMangaBook,
	deleteMangaBook,
	getMangaBooks,
	updateMangaBook,
} from "./mangaBook.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用の単行本行データ */
const makeBook = (
	overrides: Partial<{
		id: number;
		name: string;
		author_id: number | null;
		circle_id: number | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テスト単行本",
	author_id: null,
	circle_id: null,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MangaBookRepository> = {},
): MangaBookRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeBook()),
	update: vi.fn().mockResolvedValue(makeBook()),
	delete: vi.fn().mockResolvedValue(true),
	findById: vi.fn().mockResolvedValue(null),
	...overrides,
});

// ----------------------------------------------------------------
// getMangaBooks
// ----------------------------------------------------------------
describe("getMangaBooks", () => {
	it("単行本一覧を返す", async () => {
		const book = makeBook();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([book]) });
		const result = await getMangaBooks(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テスト単行本");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getMangaBooks(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createMangaBook
// ----------------------------------------------------------------
describe("createMangaBook", () => {
	it("作成された単行本を返す", async () => {
		const book = makeBook({ name: "新規単行本" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(book) });
		const result = await createMangaBook({ name: "新規単行本" }, repo);
		expect(result.name).toBe("新規単行本");
	});

	it("author_id・circle_id 付きで作成できる", async () => {
		const book = makeBook({ author_id: 2, circle_id: 3 });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(book) });
		const result = await createMangaBook(
			{ name: "単行本", author_id: 2, circle_id: 3 },
			repo,
		);
		expect(result.author_id).toBe(2);
		expect(result.circle_id).toBe(3);
	});
});

// ----------------------------------------------------------------
// updateMangaBook
// ----------------------------------------------------------------
describe("updateMangaBook", () => {
	it("更新された単行本を返す", async () => {
		const book = makeBook({ name: "更新単行本" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(book) });
		const result = await updateMangaBook(1, { name: "更新単行本" }, repo);
		expect(result.name).toBe("更新単行本");
		expect(repo.update).toHaveBeenCalledWith(1, { name: "更新単行本" });
	});

	it("Repository が null を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(null) });
		await expect(
			updateMangaBook(999, { name: "x" }, repo),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteMangaBook
// ----------------------------------------------------------------
describe("deleteMangaBook", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMangaBook(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMangaBook(999, repo)).rejects.toThrow(NotFoundError);
	});
});
