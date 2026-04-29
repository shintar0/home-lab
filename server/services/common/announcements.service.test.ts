import { describe, expect, it, vi } from "vitest";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import { getAnnouncements } from "./announcements.service.js";

/** モックの SettingsRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<SettingsRepository> = {},
): SettingsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findByKey: vi.fn().mockResolvedValue(null),
	upsert: vi.fn().mockResolvedValue({
		key: "k",
		value: "v",
		created_at: new Date(),
		updated_at: new Date(),
	}),
	...overrides,
});

/** 指定キーに値を返す findByKey モックを生成するヘルパー */
const findByKeyWith = (key: string, value: string) =>
	vi.fn().mockImplementation(async (k: string) => {
		if (k === key) {
			return { key, value, created_at: new Date(), updated_at: new Date() };
		}
		return null;
	});

// ----------------------------------------------------------------
// getAnnouncements
// ----------------------------------------------------------------
describe("getAnnouncements", () => {
	it("該当するフラグが未設定の場合は空配列を返す", async () => {
		const repo = mockRepo({ findByKey: vi.fn().mockResolvedValue(null) });
		const result = await getAnnouncements(repo);
		expect(result).toEqual([]);
	});

	it("notify.gmail_oauth_error_notified が 'true' の場合は警告アナウンスを返す", async () => {
		const repo = mockRepo({
			findByKey: findByKeyWith("notify.gmail_oauth_error_notified", "true"),
		});
		const result = await getAnnouncements(repo);
		expect(result).toHaveLength(1);
		expect(result[0].id).toBe("gmail_oauth_error");
		expect(result[0].level).toBe("warning");
		expect(result[0].message).toContain("Gmail");
	});

	it("notify.gmail_oauth_error_notified が 'false' の場合はアナウンスを返さない", async () => {
		const repo = mockRepo({
			findByKey: findByKeyWith("notify.gmail_oauth_error_notified", "false"),
		});
		const result = await getAnnouncements(repo);
		expect(result).toEqual([]);
	});
});
