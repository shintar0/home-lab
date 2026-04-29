import { describe, expect, it, vi } from "vitest";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import {
	getSettingByKey,
	getSettings,
	upsertSettings,
} from "./settings.service.js";

/** モック用の設定データ */
const makeSetting = (
	overrides: Partial<{
		key: string;
		value: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	key: "test.key",
	value: "test-value",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの SettingsRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<SettingsRepository> = {},
): SettingsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findByKey: vi.fn().mockResolvedValue(null),
	upsert: vi.fn().mockResolvedValue(makeSetting()),
	...overrides,
});

// ----------------------------------------------------------------
// getSettings
// ----------------------------------------------------------------
describe("getSettings", () => {
	it("全設定一覧を返す", async () => {
		const setting = makeSetting();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([setting]) });
		const result = await getSettings(repo);
		expect(result).toHaveLength(1);
		expect(result[0].key).toBe("test.key");
	});

	it("設定がない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getSettings(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getSettingByKey
// ----------------------------------------------------------------
describe("getSettingByKey", () => {
	it("キーで設定を取得して返す", async () => {
		const setting = makeSetting({ key: "some.key" });
		const repo = mockRepo({ findByKey: vi.fn().mockResolvedValue(setting) });
		const result = await getSettingByKey(repo, "some.key");
		expect(result?.key).toBe("some.key");
		expect(repo.findByKey).toHaveBeenCalledWith("some.key");
	});

	it("存在しないキーの場合は null を返す", async () => {
		const repo = mockRepo({ findByKey: vi.fn().mockResolvedValue(null) });
		const result = await getSettingByKey(repo, "no.such.key");
		expect(result).toBeNull();
	});
});

// ----------------------------------------------------------------
// upsertSettings
// ----------------------------------------------------------------
describe("upsertSettings", () => {
	it("設定を upsert して返す", async () => {
		const setting = makeSetting({ key: "app.name", value: "HomeLab" });
		const repo = mockRepo({ upsert: vi.fn().mockResolvedValue(setting) });
		const result = await upsertSettings(repo, {
			key: "app.name",
			value: "HomeLab",
		});
		expect(result.key).toBe("app.name");
		expect(result.value).toBe("HomeLab");
		expect(repo.upsert).toHaveBeenCalledWith({
			key: "app.name",
			value: "HomeLab",
		});
	});
});
