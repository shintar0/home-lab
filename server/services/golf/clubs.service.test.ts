import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ClubsRepository } from "../../repositories/golf/clubs.repository.js";
import type { Clubs, ClubTag } from "../../../types/golf.js";
import {
	createClub,
	deleteClub,
	getClubById,
	getClubs,
	updateClub,
} from "./clubs.service.js";

const NOW = new Date("2024-01-01T00:00:00.000Z");

/** テスト用ゴルフ場を生成するヘルパー */
const makeClub = (id: number, name = `ゴルフ場${id}`): Clubs => ({
	id,
	name,
	address: null,
	latitude: null,
	longitude: null,
	visited: false,
	created_at: NOW,
	updated_at: NOW,
});

/** テスト用タグを生成するヘルパー */
const makeTag = (id: number, name = `タグ${id}`): ClubTag => ({
	id,
	name,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<ClubsRepository> = {},
): ClubsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findTagsByClubIds: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeClub(1)),
	update: vi.fn().mockResolvedValue(makeClub(1)),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getClubs
// ----------------------------------------------------------------
describe("getClubs", () => {
	it("ゴルフ場が0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getClubs(repo);
		expect(result).toEqual([]);
		expect(repo.findTagsByClubIds).not.toHaveBeenCalled();
	});

	it("ゴルフ場のタグ情報が付与される", async () => {
		const club = makeClub(1);
		const tag = makeTag(10);
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([club]),
			findTagsByClubIds: vi
				.fn()
				.mockResolvedValue([{ club_id: 1, tag }]),
		});
		const result = await getClubs(repo);
		expect(result).toHaveLength(1);
		expect(result[0].tags).toHaveLength(1);
		expect(result[0].tags[0].name).toBe("タグ10");
	});

	it("タグがないゴルフ場は空配列のタグを持つ", async () => {
		const clubs = [makeClub(1), makeClub(2)];
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue(clubs),
			findTagsByClubIds: vi.fn().mockResolvedValue([]),
		});
		const result = await getClubs(repo);
		expect(result[0].tags).toEqual([]);
		expect(result[1].tags).toEqual([]);
	});

	it("findTagsByClubIds が正しいIDリストで呼ばれる", async () => {
		const clubs = [makeClub(1), makeClub(2)];
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue(clubs),
			findTagsByClubIds: vi.fn().mockResolvedValue([]),
		});
		await getClubs(repo);
		expect(repo.findTagsByClubIds).toHaveBeenCalledWith([1, 2]);
	});
});

// ----------------------------------------------------------------
// getClubById
// ----------------------------------------------------------------
describe("getClubById", () => {
	it("指定IDのゴルフ場を返す", async () => {
		const club = makeClub(1);
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(club) });
		const result = await getClubById(1, repo);
		expect(result.id).toBe(1);
		expect(result.name).toBe("ゴルフ場1");
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getClubById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createClub
// ----------------------------------------------------------------
describe("createClub", () => {
	it("作成されたゴルフ場を返す", async () => {
		const club = makeClub(1, "新ゴルフ場");
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(club) });
		const input = {
			name: "新ゴルフ場",
			address: null,
			latitude: null,
			longitude: null,
			visited: false,
		};
		const result = await createClub(input, repo);
		expect(result.name).toBe("新ゴルフ場");
		expect(repo.create).toHaveBeenCalledWith(input);
	});
});

// ----------------------------------------------------------------
// updateClub
// ----------------------------------------------------------------
describe("updateClub", () => {
	it("更新されたゴルフ場を返す", async () => {
		const updated = makeClub(1, "更新後ゴルフ場");
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const input = {
			name: "更新後ゴルフ場",
			address: null,
			latitude: null,
			longitude: null,
			visited: true,
		};
		const result = await updateClub(1, input, repo);
		expect(result.name).toBe("更新後ゴルフ場");
	});

	it("リポジトリが undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const input = {
			name: "x",
			address: null,
			latitude: null,
			longitude: null,
			visited: false,
		};
		await expect(updateClub(999, input, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteClub
// ----------------------------------------------------------------
describe("deleteClub", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteClub(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteClub(999, repo)).rejects.toThrow(NotFoundError);
	});
});
