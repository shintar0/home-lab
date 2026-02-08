import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type Database from "better-sqlite3";
import { createTestDb, cleanupTestDb } from "../test-utils/db.js";
import * as settingsService from "./settings.service.js";

// db.tsのモック
vi.mock("../db.js", () => ({
	db: null as Database.Database | null,
}));

describe("settings.service", () => {
	let testDb: Database.Database;

	beforeEach(async () => {
		testDb = createTestDb();
		const dbModule = await import("../db.js");
		(dbModule as { db: Database.Database }).db = testDb;
	});

	afterEach(() => {
		cleanupTestDb(testDb);
	});

	describe("getSettings", () => {
		it("すべての設定を取得できる", () => {
			testDb
				.prepare("INSERT INTO settings (key, value) VALUES (?, ?)")
				.run("initial_balance", "10000");
			testDb
				.prepare("INSERT INTO settings (key, value) VALUES (?, ?)")
				.run("theme", "dark");

			const settings = settingsService.getSettings();

			expect(settings).toEqual({
				initial_balance: "10000",
				theme: "dark",
			});
		});

		it("設定がない場合は空オブジェクトを返す", () => {
			const settings = settingsService.getSettings();
			expect(settings).toEqual({});
		});
	});

	describe("updateSettings", () => {
		it("設定を更新できる", () => {
			testDb
				.prepare("INSERT INTO settings (key, value) VALUES (?, ?)")
				.run("initial_balance", "10000");

			settingsService.updateSettings({
				initial_balance: "20000",
			});

			const result = testDb
				.prepare("SELECT value FROM settings WHERE key = ?")
				.get("initial_balance") as { value: string };
			expect(result.value).toBe("20000");
		});

		it("新しい設定を追加できる", () => {
			settingsService.updateSettings({
				theme: "light",
				currency: "JPY",
			});

			const theme = testDb
				.prepare("SELECT value FROM settings WHERE key = ?")
				.get("theme") as { value: string };
			const currency = testDb
				.prepare("SELECT value FROM settings WHERE key = ?")
				.get("currency") as { value: string };

			expect(theme.value).toBe("light");
			expect(currency.value).toBe("JPY");
		});

		it("複数の設定を一度に更新できる", () => {
			settingsService.updateSettings({
				initial_balance: "5000",
				theme: "dark",
				language: "ja",
			});

			const settings = settingsService.getSettings();
			expect(settings).toEqual({
				initial_balance: "5000",
				theme: "dark",
				language: "ja",
			});
		});

		it("既存の設定を上書きできる", () => {
			testDb
				.prepare("INSERT INTO settings (key, value) VALUES (?, ?)")
				.run("initial_balance", "10000");

			settingsService.updateSettings({
				initial_balance: "15000",
			});

			const settings = settingsService.getSettings();
			expect(settings.initial_balance).toBe("15000");
		});
	});
});
