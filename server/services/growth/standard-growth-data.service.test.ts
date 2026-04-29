import { describe, expect, it, vi } from "vitest";
import type { StandardGrowthDataRepository } from "../../repositories/growth/standard-growth-data.repository.js";
import { getStandardGrowthData } from "./standard-growth-data.service.js";

/** モック用の標準発育値データを生成するヘルパー */
const makeStandardData = (
	overrides: Partial<{
		id: number;
		sex: "male" | "female";
		age_months: number;
		height_mean: string;
		height_sd: string;
		weight_mean: string;
		weight_sd: string;
	}> = {},
) => ({
	id: 1,
	sex: "male" as const,
	age_months: 12,
	height_mean: "75.0",
	height_sd: "2.5",
	weight_mean: "9.5",
	weight_sd: "1.0",
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<StandardGrowthDataRepository> = {},
): StandardGrowthDataRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findBySex: vi.fn().mockResolvedValue([]),
	...overrides,
});

// ----------------------------------------------------------------
// getStandardGrowthData
// ----------------------------------------------------------------
describe("getStandardGrowthData", () => {
	it("sex が未指定の場合は findAll を呼び出す", async () => {
		const data = makeStandardData();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([data]) });
		const result = await getStandardGrowthData(undefined, repo);
		expect(repo.findAll).toHaveBeenCalled();
		expect(repo.findBySex).not.toHaveBeenCalled();
		expect(result).toHaveLength(1);
	});

	it("sex が 'male' の場合は findBySex を呼び出す", async () => {
		const data = makeStandardData({ sex: "male" });
		const repo = mockRepo({ findBySex: vi.fn().mockResolvedValue([data]) });
		const result = await getStandardGrowthData("male", repo);
		expect(repo.findBySex).toHaveBeenCalledWith("male");
		expect(repo.findAll).not.toHaveBeenCalled();
		expect(result[0].sex).toBe("male");
	});

	it("sex が 'female' の場合は findBySex を呼び出す", async () => {
		const data = makeStandardData({ sex: "female" });
		const repo = mockRepo({ findBySex: vi.fn().mockResolvedValue([data]) });
		const result = await getStandardGrowthData("female", repo);
		expect(repo.findBySex).toHaveBeenCalledWith("female");
		expect(result[0].sex).toBe("female");
	});

	it("データが存在しない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getStandardGrowthData(undefined, repo);
		expect(result).toEqual([]);
	});
});
