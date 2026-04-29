import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { BookmarksRepository } from "../../repositories/bookmark/bookmarks.repository.js";
import {
	createBookmark,
	deleteBookmark,
	getBookmarkById,
	getBookmarks,
	updateBookmark,
} from "./bookmarks.service.js";

const makeBookmark = (
	overrides: Partial<{
		id: number;
		url: string;
		title: string | null;
		thumbnail_url: string | null;
		hidden: boolean;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	url: "https://example.com",
	title: "テストページ",
	thumbnail_url: null,
	hidden: false,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const makeTag = (id = 1, name = "タグ") => ({
	id,
	name,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
});

const mockRepo = (
	overrides: Partial<BookmarksRepository> = {},
): BookmarksRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeBookmark()),
	create: vi.fn().mockResolvedValue(makeBookmark()),
	update: vi.fn().mockResolvedValue(makeBookmark()),
	delete: vi.fn().mockResolvedValue(true),
	addTags: vi.fn().mockResolvedValue(undefined),
	deleteTags: vi.fn().mockResolvedValue(undefined),
	insertTags: vi.fn().mockResolvedValue(undefined),
	findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
	...overrides,
});

// ----------------------------------------------------------------
// getBookmarks
// ----------------------------------------------------------------
describe("getBookmarks", () => {
	it("ブックマーク一覧をタグ込みで返す", async () => {
		const bm = makeBookmark({ id: 1 });
		const tag = makeTag(1, "技術");
		const tagMap = new Map([[1, [tag]]]);
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([bm]),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(tagMap),
		});
		const result = await getBookmarks({ hidden: false }, repo);
		expect(result).toHaveLength(1);
		expect(result[0].tags).toHaveLength(1);
		expect(result[0].tags[0].name).toBe("技術");
	});

	it("ブックマークがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getBookmarks({ hidden: false }, repo);
		expect(result).toEqual([]);
	});

	it("タグが紐づいていないブックマークはtagsが空配列になる", async () => {
		const bm = makeBookmark({ id: 1 });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([bm]),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		const result = await getBookmarks({ hidden: false }, repo);
		expect(result[0].tags).toEqual([]);
	});

	it("optionsをfindAllに渡す", async () => {
		const repo = mockRepo();
		await getBookmarks({ hidden: true, tagId: 5 }, repo);
		expect(repo.findAll).toHaveBeenCalledWith({ hidden: true, tagId: 5 });
	});
});

// ----------------------------------------------------------------
// getBookmarkById
// ----------------------------------------------------------------
describe("getBookmarkById", () => {
	it("指定IDのブックマークをタグ込みで返す", async () => {
		const bm = makeBookmark({ id: 2, url: "https://example.com/page" });
		const tag = makeTag(1, "読書");
		const tagMap = new Map([[2, [tag]]]);
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(bm),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(tagMap),
		});
		const result = await getBookmarkById(2, repo);
		expect(result.url).toBe("https://example.com/page");
		expect(result.tags[0].name).toBe("読書");
	});

	it("見つからない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getBookmarkById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createBookmark
// ----------------------------------------------------------------
describe("createBookmark", () => {
	it("作成されたブックマークをタグ込みで返す", async () => {
		const bm = makeBookmark({ id: 3, url: "https://new.com" });
		const repo = mockRepo({
			create: vi.fn().mockResolvedValue(bm),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		const result = await createBookmark(
			{
				url: "https://new.com",
				hidden: false,
				tag_ids: undefined,
				title: undefined,
				thumbnail_url: undefined,
			},
			{ title: null, thumbnail_url: null },
			repo,
		);
		expect(result.url).toBe("https://new.com");
		expect(result.tags).toEqual([]);
		expect(repo.addTags).not.toHaveBeenCalled();
	});

	it("tag_idsが指定された場合はaddTagsを呼ぶ", async () => {
		const bm = makeBookmark({ id: 4 });
		const repo = mockRepo({
			create: vi.fn().mockResolvedValue(bm),
			addTags: vi.fn().mockResolvedValue(undefined),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		await createBookmark(
			{ url: "https://example.com", hidden: false, tag_ids: [1, 2] },
			{ title: null, thumbnail_url: null },
			repo,
		);
		expect(repo.addTags).toHaveBeenCalledWith(4, [1, 2]);
	});

	it("bodyのtitleはmetaのtitleより優先される", async () => {
		const bm = makeBookmark({ id: 5 });
		const repo = mockRepo({
			create: vi.fn().mockResolvedValue(bm),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		await createBookmark(
			{
				url: "https://example.com",
				hidden: false,
				title: "クライアントタイトル",
			},
			{ title: "サーバータイトル", thumbnail_url: null },
			repo,
		);
		expect(repo.create).toHaveBeenCalledWith(
			expect.objectContaining({ title: "クライアントタイトル" }),
		);
	});

	it("bodyにtitleがない場合はmetaのtitleを使う", async () => {
		const bm = makeBookmark({ id: 6 });
		const repo = mockRepo({
			create: vi.fn().mockResolvedValue(bm),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		await createBookmark(
			{ url: "https://example.com", hidden: false },
			{ title: "OGPタイトル", thumbnail_url: null },
			repo,
		);
		expect(repo.create).toHaveBeenCalledWith(
			expect.objectContaining({ title: "OGPタイトル" }),
		);
	});
});

// ----------------------------------------------------------------
// updateBookmark
// ----------------------------------------------------------------
describe("updateBookmark", () => {
	it("更新されたブックマークをタグ込みで返す", async () => {
		const bm = makeBookmark({ id: 1, url: "https://updated.com" });
		const repo = mockRepo({
			update: vi.fn().mockResolvedValue(bm),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		const result = await updateBookmark(
			1,
			{ url: "https://updated.com", title: null, thumbnail_url: null },
			repo,
		);
		expect(result.url).toBe("https://updated.com");
		expect(repo.deleteTags).not.toHaveBeenCalled();
	});

	it("Repositoryがundefinedを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updateBookmark(
				999,
				{ url: "https://example.com", title: null, thumbnail_url: null },
				repo,
			),
		).rejects.toThrow(NotFoundError);
	});

	it("tag_idsが指定された場合はタグを全置換する", async () => {
		const bm = makeBookmark({ id: 1 });
		const repo = mockRepo({
			update: vi.fn().mockResolvedValue(bm),
			deleteTags: vi.fn().mockResolvedValue(undefined),
			insertTags: vi.fn().mockResolvedValue(undefined),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		await updateBookmark(
			1,
			{
				url: "https://example.com",
				title: null,
				thumbnail_url: null,
				tag_ids: [3, 4],
			},
			repo,
		);
		expect(repo.deleteTags).toHaveBeenCalledWith(1);
		expect(repo.insertTags).toHaveBeenCalledWith(1, [3, 4]);
	});

	it("tag_idsが空配列の場合はタグを全削除する", async () => {
		const bm = makeBookmark({ id: 1 });
		const repo = mockRepo({
			update: vi.fn().mockResolvedValue(bm),
			deleteTags: vi.fn().mockResolvedValue(undefined),
			insertTags: vi.fn().mockResolvedValue(undefined),
			findTagsByBookmarkIds: vi.fn().mockResolvedValue(new Map()),
		});
		await updateBookmark(
			1,
			{
				url: "https://example.com",
				title: null,
				thumbnail_url: null,
				tag_ids: [],
			},
			repo,
		);
		expect(repo.deleteTags).toHaveBeenCalledWith(1);
		expect(repo.insertTags).not.toHaveBeenCalled();
	});
});

// ----------------------------------------------------------------
// deleteBookmark
// ----------------------------------------------------------------
describe("deleteBookmark", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteBookmark(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteBookmark(999, repo)).rejects.toThrow(NotFoundError);
	});
});
