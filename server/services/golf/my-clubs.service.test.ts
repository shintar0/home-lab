import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MyClubsRepository } from "../../repositories/golf/myClubs.repository.js";
import type { MyClubs } from "../../../types/golf.js";
import {
	createMyClub,
	deleteMyClub,
	getMyClubById,
	getMyClubs,
	updateMyClub,
} from "./my-clubs.service.js";

const NOW = new Date("2024-01-01T00:00:00.000Z");

/** テスト用マイクラブを生成するヘルパー */
const makeMyClub = (id: number, name = `クラブ${id}`): MyClubs => ({
	id,
	name,
	product_name: null,
	club_number: "1W",
	loft_angle: null,
	created_at: NOW,
	updated_at: NOW,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MyClubsRepository> = {},
): MyClubsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(undefined),
	create: vi.fn().mockResolvedValue(makeMyClub(1)),
	update: vi.fn().mockResolvedValue(makeMyClub(1)),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMyClubs
// ----------------------------------------------------------------
describe("getMyClubs", () => {
	it("マイクラブ一覧を返す", async () => {
		const clubs = [makeMyClub(1), makeMyClub(2, "ドライバー")];
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue(clubs) });
		const result = await getMyClubs(repo);
		expect(result).toHaveLength(2);
		expect(result[1].name).toBe("ドライバー");
	});

	it("0件の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getMyClubs(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getMyClubById
// ----------------------------------------------------------------
describe("getMyClubById", () => {
	it("指定IDのマイクラブを返す", async () => {
		const club = makeMyClub(1);
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(club) });
		const result = await getMyClubById(1, repo);
		expect(result.id).toBe(1);
		expect(result.name).toBe("クラブ1");
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getMyClubById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createMyClub
// ----------------------------------------------------------------
describe("createMyClub", () => {
	it("作成されたマイクラブを返す", async () => {
		const club = makeMyClub(1, "7番アイアン");
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(club) });
		const input = {
			name: "7番アイアン",
			product_name: null,
			club_number: "7I",
			loft_angle: 34.0,
		};
		const result = await createMyClub(input, repo);
		expect(result.name).toBe("7番アイアン");
		expect(repo.create).toHaveBeenCalledWith(input);
	});
});

// ----------------------------------------------------------------
// updateMyClub
// ----------------------------------------------------------------
describe("updateMyClub", () => {
	it("更新されたマイクラブを返す", async () => {
		const updated: MyClubs = {
			...makeMyClub(1),
			name: "更新後クラブ",
			club_number: "5I",
		};
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const input = {
			name: "更新後クラブ",
			product_name: null,
			club_number: "5I",
			loft_angle: null,
		};
		const result = await updateMyClub(1, input, repo);
		expect(result.name).toBe("更新後クラブ");
		expect(result.club_number).toBe("5I");
	});

	it("リポジトリが undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const input = {
			name: "x",
			product_name: null,
			club_number: "1W",
			loft_angle: null,
		};
		await expect(updateMyClub(999, input, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteMyClub
// ----------------------------------------------------------------
describe("deleteMyClub", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMyClub(1, repo)).resolves.toBeUndefined();
	});

	it("リポジトリが false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMyClub(999, repo)).rejects.toThrow(NotFoundError);
	});
});
