import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../logger.js", () => ({
	default: {
		info: vi.fn(),
		error: vi.fn(),
	},
}));

// Bun.gc は Node 上の vitest では使えないため、GC ラッパーだけ差し替える
vi.mock("./index.js", () => ({
	runWithGC: async (fn: () => Promise<unknown>) => {
		await fn();
	},
}));

import logger from "../logger.js";
import { runLoggedJob } from "./daily.js";

describe("runLoggedJob", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("成功時は start と done をログに出す", async () => {
		await runLoggedJob("test:ok", async () => {
			// 何もしない
		});

		expect(logger.info).toHaveBeenCalledWith("[cron] start test:ok");
		expect(logger.info).toHaveBeenCalledWith(
			expect.stringMatching(/^\[cron\] done test:ok \(\d+ms\)$/),
		);
		expect(logger.error).not.toHaveBeenCalled();
	});

	it("失敗時は failed を出し、例外を外へ投げない", async () => {
		await expect(
			runLoggedJob("test:fail", async () => {
				throw new Error("boom");
			}),
		).resolves.toBeUndefined();

		expect(logger.error).toHaveBeenCalledWith(
			expect.stringMatching(/^\[cron\] failed test:fail \(\d+ms\)$/),
			expect.objectContaining({ error: "boom" }),
		);
	});
});
