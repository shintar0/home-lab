import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { BookmarkTagRepository } from "../../repositories/bookmark/bookmarkTag.repository.js";
import {
	attachTagToBookmark,
	createBookmarkTag,
	deleteBookmarkTag,
	detachTagFromBookmark,
	getBookmarkTags,
	getTagsByBookmarkId,
	getTagsByBookmarkIds,
	replaceTagsOnBookmark,
} from "./bookmarkTag.service.js";

const makeTag = (
	overrides: Partial<{
		id: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テストタグ",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const makeAttachment = (
	overrides: Partial<{
		id: number;
		bookmark_id: number;
		tag_id: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	bookmark_id: 10,
	tag_id: 1,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const mockRepo = (
	overrides: Partial<BookmarkTagRepository> = {},
): BookmarkTagRepository => ({
	findByHidden: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeTag()),
	delete: vi.fn().mockResolvedValue(true),
	bookmarkExists: vi.fn().mockResolvedValue(true),
	findTagsByBookmarkId: vi.fn().mockResolvedValue([]),
	findAttachment: vi.fn().mockResolvedValue(null),
	attachTag: vi.fn().mockResolvedValue(makeAttachment()),
	detachTag: vi.fn().mockResolvedValue(true),
	deleteTagsByBookmarkId: vi.fn().mockResolvedValue(undefined),
	attachTags: vi.fn().mockResolvedValue(undefined),
	findTagsByBookmarkIds: vi.fn().mockResolvedValue([]),
	...overrides,
});

// ----------------------------------------------------------------
// getBookmarkTags
// ----------------------------------------------------------------
describe("getBookmarkTags", () => {
	it("hidden=falseのタグ一覧を返す", async () => {
		const tag = makeTag({ name: "公開タグ" });
		const repo = mockRepo({
			findByHidden: vi.fn().mockResolvedValue([tag]),
		});
		const result = await getBookmarkTags(false, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("公開タグ");
		expect(repo.findByHidden).toHaveBeenCalledWith(false);
	});

	it("hidden=trueのタグ一覧を返す", async () => {
		const repo = mockRepo({ findByHidden: vi.fn().mockResolvedValue([]) });
		await getBookmarkTags(true, repo);
		expect(repo.findByHidden).toHaveBeenCalledWith(true);
	});
});

// ----------------------------------------------------------------
// createBookmarkTag
// ----------------------------------------------------------------
describe("createBookmarkTag", () => {
	it("作成されたタグを返す", async () => {
		const created = makeTag({ name: "新規タグ" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const result = await createBookmarkTag("新規タグ", repo);
		expect(result.name).toBe("新規タグ");
		expect(repo.create).toHaveBeenCalledWith("新規タグ");
	});
});

// ----------------------------------------------------------------
// deleteBookmarkTag
// ----------------------------------------------------------------
describe("deleteBookmarkTag", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteBookmarkTag(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteBookmarkTag(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// getTagsByBookmarkId
// ----------------------------------------------------------------
describe("getTagsByBookmarkId", () => {
	it("ブックマークが存在する場合はタグ一覧を返す", async () => {
		const tag = makeTag({ name: "旅行" });
		const repo = mockRepo({
			bookmarkExists: vi.fn().mockResolvedValue(true),
			findTagsByBookmarkId: vi.fn().mockResolvedValue([tag]),
		});
		const result = await getTagsByBookmarkId(10, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("旅行");
	});

	it("ブックマークが存在しない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({
			bookmarkExists: vi.fn().mockResolvedValue(false),
		});
		await expect(getTagsByBookmarkId(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// attachTagToBookmark
// ----------------------------------------------------------------
describe("attachTagToBookmark", () => {
	it("タグが未紐付けの場合は新規紐付けを作成して返す", async () => {
		const attachment = makeAttachment({ bookmark_id: 10, tag_id: 2 });
		const repo = mockRepo({
			bookmarkExists: vi.fn().mockResolvedValue(true),
			findAttachment: vi.fn().mockResolvedValue(null),
			attachTag: vi.fn().mockResolvedValue(attachment),
		});
		const result = await attachTagToBookmark(10, 2, repo);
		expect(result.bookmark_id).toBe(10);
		expect(result.tag_id).toBe(2);
		expect(repo.attachTag).toHaveBeenCalledWith(10, 2);
	});

	it("タグが既に紐付き済みの場合は既存レコードをそのまま返す", async () => {
		const existing = makeAttachment({ bookmark_id: 10, tag_id: 1 });
		const repo = mockRepo({
			bookmarkExists: vi.fn().mockResolvedValue(true),
			findAttachment: vi.fn().mockResolvedValue(existing),
			attachTag: vi.fn(),
		});
		const result = await attachTagToBookmark(10, 1, repo);
		expect(result).toEqual(existing);
		expect(repo.attachTag).not.toHaveBeenCalled();
	});

	it("ブックマークが存在しない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({
			bookmarkExists: vi.fn().mockResolvedValue(false),
		});
		await expect(attachTagToBookmark(999, 1, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// detachTagFromBookmark
// ----------------------------------------------------------------
describe("detachTagFromBookmark", () => {
	it("正常に外せる場合は何も返さない", async () => {
		const repo = mockRepo({ detachTag: vi.fn().mockResolvedValue(true) });
		await expect(
			detachTagFromBookmark(10, 1, repo),
		).resolves.toBeUndefined();
		expect(repo.detachTag).toHaveBeenCalledWith(10, 1);
	});

	it("紐付けが存在しない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ detachTag: vi.fn().mockResolvedValue(false) });
		await expect(detachTagFromBookmark(10, 999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// replaceTagsOnBookmark
// ----------------------------------------------------------------
describe("replaceTagsOnBookmark", () => {
	it("既存タグを全削除してから新しいタグを一括付与する", async () => {
		const repo = mockRepo({
			deleteTagsByBookmarkId: vi.fn().mockResolvedValue(undefined),
			attachTags: vi.fn().mockResolvedValue(undefined),
		});
		await replaceTagsOnBookmark(10, [1, 2, 3], repo);
		expect(repo.deleteTagsByBookmarkId).toHaveBeenCalledWith(10);
		expect(repo.attachTags).toHaveBeenCalledWith(10, [1, 2, 3]);
	});

	it("tagIdsが空でも全削除→空付与を呼ぶ", async () => {
		const repo = mockRepo({
			deleteTagsByBookmarkId: vi.fn().mockResolvedValue(undefined),
			attachTags: vi.fn().mockResolvedValue(undefined),
		});
		await replaceTagsOnBookmark(10, [], repo);
		expect(repo.deleteTagsByBookmarkId).toHaveBeenCalledWith(10);
		expect(repo.attachTags).toHaveBeenCalledWith(10, []);
	});
});

// ----------------------------------------------------------------
// getTagsByBookmarkIds
// ----------------------------------------------------------------
describe("getTagsByBookmarkIds", () => {
	it("複数bookmarkIdに紐づくタグをMapで返す", async () => {
		const tag1 = makeTag({ id: 1, name: "タグA" });
		const tag2 = makeTag({ id: 2, name: "タグB" });
		const repo = mockRepo({
			findTagsByBookmarkIds: vi.fn().mockResolvedValue([
				{ bookmark_id: 10, tag: tag1 },
				{ bookmark_id: 10, tag: tag2 },
				{ bookmark_id: 20, tag: tag1 },
			]),
		});
		const result = await getTagsByBookmarkIds([10, 20], repo);
		expect(result.get(10)).toHaveLength(2);
		expect(result.get(20)).toHaveLength(1);
		expect(repo.findTagsByBookmarkIds).toHaveBeenCalledWith([10, 20]);
	});

	it("紐付けがない場合は空のMapを返す", async () => {
		const repo = mockRepo({
			findTagsByBookmarkIds: vi.fn().mockResolvedValue([]),
		});
		const result = await getTagsByBookmarkIds([10], repo);
		expect(result.size).toBe(0);
	});
});
