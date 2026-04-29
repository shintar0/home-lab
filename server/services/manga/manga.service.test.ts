import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaRepository } from "../../repositories/manga/manga.repository.js";

// R2 ライブラリをモック（DB接続・実通信なし）
vi.mock("../../lib/r2.js", () => ({
	getPresignedUrl: vi.fn().mockResolvedValue("https://r2.example.com/page.jpg"),
	deleteObjects: vi.fn().mockResolvedValue(undefined),
}));

import {
	createManga,
	deleteManga,
	getMangaById,
	getMangas,
	updateManga,
} from "./manga.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用の漫画行データ */
const makeManga = (
	overrides: Partial<{
		id: number;
		title: string;
		r2_prefix: string;
		page_count: number;
		hidden: boolean;
		super_secret: boolean;
		author_id: number | null;
		circle_id: number | null;
		book_id: number | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	title: "テスト漫画",
	r2_prefix: "manga/uuid-001/",
	page_count: 2,
	hidden: false,
	super_secret: false,
	author_id: null,
	circle_id: null,
	book_id: null,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** タグ付き漫画データ */
const makeMangaWithTags = (overrides = {}) => ({
	...makeManga(overrides),
	tags: [],
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MangaRepository> = {},
): MangaRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeManga()),
	create: vi.fn().mockResolvedValue(makeMangaWithTags()),
	update: vi.fn().mockResolvedValue(makeManga()),
	delete: vi.fn().mockResolvedValue(makeManga()),
	...overrides,
});

// ----------------------------------------------------------------
// getMangas
// ----------------------------------------------------------------
describe("getMangas", () => {
	it("タグ付き漫画一覧を返す", async () => {
		const manga = makeMangaWithTags();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([manga]) });
		const result = await getMangas({ hidden: false, superSecret: false }, repo);
		expect(result).toHaveLength(1);
		expect(result[0].title).toBe("テスト漫画");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getMangas({ hidden: false, superSecret: false }, repo);
		expect(result).toEqual([]);
	});

	it("オプションをリポジトリに転送する", async () => {
		const repo = mockRepo();
		await getMangas({ hidden: true, superSecret: false, tagId: 3 }, repo);
		expect(repo.findAll).toHaveBeenCalledWith({
			hidden: true,
			superSecret: false,
			tagId: 3,
		});
	});
});

// ----------------------------------------------------------------
// getMangaById
// ----------------------------------------------------------------
describe("getMangaById", () => {
	it("漫画が見つかった場合は page_urls を含む詳細を返す", async () => {
		const manga = makeManga({ page_count: 2 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(manga) });
		const result = await getMangaById(1, repo);
		expect(result.title).toBe("テスト漫画");
		// page_count=2 なので 2 件の URL が生成される
		expect(result.page_urls).toHaveLength(2);
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getMangaById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createManga
// ----------------------------------------------------------------
describe("createManga", () => {
	it("作成された漫画を返す", async () => {
		const manga = makeMangaWithTags({ title: "新規漫画" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(manga) });
		const result = await createManga(
			{
				title: "新規漫画",
				r2_prefix: "manga/new/",
				page_count: 10,
				hidden: false,
				super_secret: false,
				tag_ids: [],
			},
			repo,
		);
		expect(result.title).toBe("新規漫画");
	});
});

// ----------------------------------------------------------------
// updateManga
// ----------------------------------------------------------------
describe("updateManga", () => {
	it("更新された漫画を返す", async () => {
		const manga = makeManga({ title: "更新漫画" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(manga) });
		const result = await updateManga(1, { title: "更新漫画" }, repo);
		expect(result.title).toBe("更新漫画");
		expect(repo.update).toHaveBeenCalledWith(1, { title: "更新漫画" });
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(updateManga(999, { title: "x" }, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteManga
// ----------------------------------------------------------------
describe("deleteManga", () => {
	it("正常に削除できる場合は何も返さない（R2ファイルも削除）", async () => {
		const manga = makeManga({ page_count: 1, r2_prefix: "manga/del/" });
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(manga) });
		await expect(deleteManga(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(undefined) });
		await expect(deleteManga(999, repo)).rejects.toThrow(NotFoundError);
	});
});
