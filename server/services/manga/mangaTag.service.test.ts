import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaTagRepository } from "../../repositories/manga/mangaTag.repository.js";
import {
	attachTagToManga,
	createMangaTag,
	deleteMangaTag,
	detachTagFromManga,
	getMangaTags,
	getTagsByMangaId,
} from "./mangaTag.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のタグ行データ */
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
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モック用の漫画タグ中間テーブル行データ */
const makeAttachment = (
	overrides: Partial<{
		id: number;
		manga_id: number;
		tag_id: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	manga_id: 10,
	tag_id: 1,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MangaTagRepository> = {},
): MangaTagRepository => ({
	findByVisibility: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeTag()),
	delete: vi.fn().mockResolvedValue(true),
	findTagsByMangaId: vi.fn().mockResolvedValue([]),
	findAttachment: vi.fn().mockResolvedValue(null),
	attachTag: vi.fn().mockResolvedValue(makeAttachment()),
	detachTag: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMangaTags
// ----------------------------------------------------------------
describe("getMangaTags", () => {
	it("表示モードに対応するタグ一覧を返す", async () => {
		const tag = makeTag();
		const repo = mockRepo({
			findByVisibility: vi.fn().mockResolvedValue([tag]),
		});
		const result = await getMangaTags(false, false, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テストタグ");
		expect(repo.findByVisibility).toHaveBeenCalledWith(false, false);
	});

	it("hidden=true でリポジトリに転送される", async () => {
		const repo = mockRepo();
		await getMangaTags(true, false, repo);
		expect(repo.findByVisibility).toHaveBeenCalledWith(true, false);
	});

	it("superSecret=true でリポジトリに転送される", async () => {
		const repo = mockRepo();
		await getMangaTags(false, true, repo);
		expect(repo.findByVisibility).toHaveBeenCalledWith(false, true);
	});
});

// ----------------------------------------------------------------
// createMangaTag
// ----------------------------------------------------------------
describe("createMangaTag", () => {
	it("作成されたタグを返す", async () => {
		const tag = makeTag({ name: "新規タグ" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(tag) });
		const result = await createMangaTag("新規タグ", repo);
		expect(result.name).toBe("新規タグ");
		expect(repo.create).toHaveBeenCalledWith("新規タグ");
	});
});

// ----------------------------------------------------------------
// deleteMangaTag
// ----------------------------------------------------------------
describe("deleteMangaTag", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMangaTag(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMangaTag(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// getTagsByMangaId
// ----------------------------------------------------------------
describe("getTagsByMangaId", () => {
	it("指定漫画のタグ一覧を返す", async () => {
		const tag = makeTag();
		const repo = mockRepo({
			findTagsByMangaId: vi.fn().mockResolvedValue([tag]),
		});
		const result = await getTagsByMangaId(10, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テストタグ");
		expect(repo.findTagsByMangaId).toHaveBeenCalledWith(10);
	});
});

// ----------------------------------------------------------------
// attachTagToManga
// ----------------------------------------------------------------
describe("attachTagToManga", () => {
	it("既に紐付けが存在する場合は既存レコードを返す", async () => {
		const existing = makeAttachment();
		const repo = mockRepo({
			findAttachment: vi.fn().mockResolvedValue(existing),
		});
		const result = await attachTagToManga(10, 1, repo);
		expect(result).toEqual(existing);
		// 既存の場合は attachTag を呼ばない
		expect(repo.attachTag).not.toHaveBeenCalled();
	});

	it("紐付けが存在しない場合は新規作成して返す", async () => {
		const attachment = makeAttachment();
		const repo = mockRepo({
			findAttachment: vi.fn().mockResolvedValue(null),
			attachTag: vi.fn().mockResolvedValue(attachment),
		});
		const result = await attachTagToManga(10, 1, repo);
		expect(result).toEqual(attachment);
		expect(repo.attachTag).toHaveBeenCalledWith(10, 1);
	});
});

// ----------------------------------------------------------------
// detachTagFromManga
// ----------------------------------------------------------------
describe("detachTagFromManga", () => {
	it("正常に外せる場合は何も返さない", async () => {
		const repo = mockRepo({ detachTag: vi.fn().mockResolvedValue(true) });
		await expect(detachTagFromManga(10, 1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ detachTag: vi.fn().mockResolvedValue(false) });
		await expect(detachTagFromManga(10, 999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
