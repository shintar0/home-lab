import { describe, expect, it, vi } from "vitest";
import type { HomeCountsRepository } from "../../repositories/home/home-counts.repository.js";
import { getHomeCounts } from "./home-counts.service.js";

/** モックの HomeCounts データを生成するヘルパー */
const makeHomeCounts = () => ({
	bookmark: 10,
	manga: 5,
	movie: 3,
	password: 20,
	spot: 8,
	mailBlacklist: 2,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<HomeCountsRepository> = {},
): HomeCountsRepository => ({
	getCounts: vi.fn().mockResolvedValue(makeHomeCounts()),
	...overrides,
});

// ----------------------------------------------------------------
// getHomeCounts
// ----------------------------------------------------------------
describe("getHomeCounts", () => {
	it("Repository から件数を取得して返す", async () => {
		const counts = makeHomeCounts();
		const repo = mockRepo({ getCounts: vi.fn().mockResolvedValue(counts) });
		const result = await getHomeCounts(repo);
		expect(result.bookmark).toBe(10);
		expect(result.manga).toBe(5);
		expect(result.movie).toBe(3);
		expect(result.password).toBe(20);
		expect(result.spot).toBe(8);
		expect(result.mailBlacklist).toBe(2);
	});

	it("getCounts が Repository に委譲される", async () => {
		const repo = mockRepo();
		await getHomeCounts(repo);
		expect(repo.getCounts).toHaveBeenCalledOnce();
	});
});
