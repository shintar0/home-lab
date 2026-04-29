import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { SpotsRepository } from "../../repositories/spot/spots.repository.js";
import {
	createSpot,
	deleteSpot,
	getSpotById,
	getSpots,
	updateSpot,
} from "./spots.service.js";

const makeSpot = (
	overrides: Partial<{
		id: number;
		name: string;
		tags: string[] | null;
		chain_id: number | null;
		lat: number | null;
		lng: number | null;
		address: string | null;
		url: string | null;
		memo: string | null;
		visited: boolean;
		visited_date: string | null;
		rating: number | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テストスポット",
	tags: null,
	chain_id: null,
	lat: null,
	lng: null,
	address: null,
	url: null,
	memo: null,
	visited: false,
	visited_date: null,
	rating: null,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const makeBody = (
	overrides: Partial<{
		name: string;
		tags: string[] | null;
		chain_id: number | null;
		lat: number | null;
		lng: number | null;
		address: string | null;
		url: string | null;
		memo: string | null;
		visited: boolean;
		visited_date: string | null;
		rating: number | null;
	}> = {},
) => ({
	name: "テストスポット",
	tags: null,
	chain_id: null,
	lat: null,
	lng: null,
	address: null,
	url: null,
	memo: null,
	visited: false,
	visited_date: null,
	rating: null,
	...overrides,
});

const mockRepo = (
	overrides: Partial<SpotsRepository> = {},
): SpotsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeSpot()),
	create: vi.fn().mockResolvedValue(makeSpot()),
	update: vi.fn().mockResolvedValue(makeSpot()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getSpots
// ----------------------------------------------------------------
describe("getSpots", () => {
	it("スポット一覧を返す", async () => {
		const spot = makeSpot({ name: "渋谷スポット" });
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([spot]) });
		const result = await getSpots({ visited: undefined }, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("渋谷スポット");
	});

	it("visited=trueでフィルタリングしてfindAllを呼ぶ", async () => {
		const repo = mockRepo();
		await getSpots({ visited: true }, repo);
		expect(repo.findAll).toHaveBeenCalledWith({ visited: true });
	});

	it("visited未指定でもfindAllを呼ぶ", async () => {
		const repo = mockRepo();
		await getSpots({ visited: undefined }, repo);
		expect(repo.findAll).toHaveBeenCalledWith({ visited: undefined });
	});

	it("登録なしの場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getSpots({ visited: undefined }, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getSpotById
// ----------------------------------------------------------------
describe("getSpotById", () => {
	it("指定IDのスポットを返す", async () => {
		const spot = makeSpot({ id: 5, name: "浅草スポット" });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(spot) });
		const result = await getSpotById(5, repo);
		expect(result.name).toBe("浅草スポット");
		expect(repo.findById).toHaveBeenCalledWith(5);
	});

	it("見つからない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getSpotById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createSpot
// ----------------------------------------------------------------
describe("createSpot", () => {
	it("作成されたスポットを返す", async () => {
		const created = makeSpot({ name: "新規スポット" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const result = await createSpot(makeBody({ name: "新規スポット" }), repo);
		expect(result.name).toBe("新規スポット");
	});

	it("visitedとoptionalフィールドを正しくrepo.createに渡す", async () => {
		const repo = mockRepo();
		await createSpot(
			makeBody({
				name: "訪問済み",
				visited: true,
				visited_date: "2024-06-15",
				rating: 4,
				tags: ["グルメ"],
			}),
			repo,
		);
		expect(repo.create).toHaveBeenCalledWith(
			expect.objectContaining({
				name: "訪問済み",
				visited: true,
				visited_date: "2024-06-15",
				rating: 4,
				tags: ["グルメ"],
			}),
		);
	});
});

// ----------------------------------------------------------------
// updateSpot
// ----------------------------------------------------------------
describe("updateSpot", () => {
	it("更新されたスポットを返す", async () => {
		const updated = makeSpot({ name: "更新スポット" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const result = await updateSpot(
			1,
			makeBody({ name: "更新スポット" }),
			repo,
		);
		expect(result.name).toBe("更新スポット");
	});

	it("Repositoryがundefinedを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(updateSpot(999, makeBody(), repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteSpot
// ----------------------------------------------------------------
describe("deleteSpot", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteSpot(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteSpot(999, repo)).rejects.toThrow(NotFoundError);
	});
});
