import { describe, expect, it, vi } from "vitest";
import type { ClubClubTag, ClubTag } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ClubTagRepository } from "../../repositories/golf/clubTag.repository.js";
import {
	attachTagToClub,
	createClubTag,
	deleteClubTag,
	detachTagFromClub,
	getClubTags,
	getTagsByClubId,
} from "./clubTag.service.js";

const NOW = new Date("2024-01-01T00:00:00.000Z");

/** テスト用タグを生成するヘルパー */
const makeTag = (id: number, name = `タグ${id}`): ClubTag => ({
	id,
	name,
	created_at: NOW,
	updated_at: NOW,
});

/** テスト用中間テーブル行を生成するヘルパー */
const makeClubClubTag = (clubId: number, tagId: number): ClubClubTag => ({
	id: 1,
	club_id: clubId,
	tag_id: tagId,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<ClubTagRepository> = {},
): ClubTagRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeTag(1)),
	delete: vi.fn().mockResolvedValue(true),
	findByClubId: vi.fn().mockResolvedValue([]),
	attachToClub: vi.fn().mockResolvedValue(makeClubClubTag(1, 1)),
	detachFromClub: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getClubTags
// ----------------------------------------------------------------
describe("getClubTags", () => {
	it("リポジトリから取得したタグ一覧を返す", async () => {
		const tags = [makeTag(1), makeTag(2)];
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue(tags) });
		const result = await getClubTags(repo);
		expect(result).toHaveLength(2);
		expect(result[0].name).toBe("タグ1");
	});

	it("タグが0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getClubTags(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createClubTag
// ----------------------------------------------------------------
describe("createClubTag", () => {
	it("作成されたタグを返す", async () => {
		const tag = makeTag(1, "新タグ");
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(tag) });
		const result = await createClubTag("新タグ", repo);
		expect(result.id).toBe(1);
		expect(result.name).toBe("新タグ");
		expect(repo.create).toHaveBeenCalledWith("新タグ");
	});
});

// ----------------------------------------------------------------
// deleteClubTag
// ----------------------------------------------------------------
describe("deleteClubTag", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteClubTag(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteClubTag(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// getTagsByClubId
// ----------------------------------------------------------------
describe("getTagsByClubId", () => {
	it("指定ゴルフ場IDのタグ一覧を返す", async () => {
		const tags = [makeTag(1), makeTag(2)];
		const repo = mockRepo({ findByClubId: vi.fn().mockResolvedValue(tags) });
		const result = await getTagsByClubId(10, repo);
		expect(result).toHaveLength(2);
		expect(repo.findByClubId).toHaveBeenCalledWith(10);
	});

	it("タグが0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findByClubId: vi.fn().mockResolvedValue([]) });
		const result = await getTagsByClubId(10, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// attachTagToClub
// ----------------------------------------------------------------
describe("attachTagToClub", () => {
	it("紐付けた ClubClubTag を返す", async () => {
		const relation = makeClubClubTag(10, 5);
		const repo = mockRepo({
			attachToClub: vi.fn().mockResolvedValue(relation),
		});
		const result = await attachTagToClub(10, 5, repo);
		expect(result.club_id).toBe(10);
		expect(result.tag_id).toBe(5);
		expect(repo.attachToClub).toHaveBeenCalledWith(10, 5);
	});
});

// ----------------------------------------------------------------
// detachTagFromClub
// ----------------------------------------------------------------
describe("detachTagFromClub", () => {
	it("正常に外せる場合は何も返さない", async () => {
		const repo = mockRepo({ detachFromClub: vi.fn().mockResolvedValue(true) });
		await expect(detachTagFromClub(10, 5, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ detachFromClub: vi.fn().mockResolvedValue(false) });
		await expect(detachTagFromClub(10, 999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
