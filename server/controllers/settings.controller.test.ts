import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import type Database from "better-sqlite3";
import type { Express } from "express";
import { createTestDb, cleanupTestDb } from "../test-utils/db.js";
import { createTestApp } from "../test-utils/app.js";

// db.tsのモック
vi.mock("../db.js", () => ({
	db: null as Database.Database | null,
}));

// loggerのモック
vi.mock("../logger.js", () => ({
	default: {
		info: vi.fn(),
		error: vi.fn(),
		warn: vi.fn(),
		debug: vi.fn(),
	},
}));

describe("Settings API", () => {
	let app: Express;
	let testDb: Database.Database;

	beforeEach(async () => {
		testDb = createTestDb();
		const dbModule = await import("../db.js");
		(dbModule as { db: Database.Database }).db = testDb;
		app = createTestApp();
	});

	afterEach(() => {
		cleanupTestDb(testDb);
	});

	describe("GET /api/settings", () => {
		it("設定を取得できる", async () => {
			testDb
				.prepare("INSERT INTO settings (key, value) VALUES (?, ?)")
				.run("initial_balance", "10000");
			testDb
				.prepare("INSERT INTO settings (key, value) VALUES (?, ?)")
				.run("theme", "dark");

			const response = await request(app).get("/api/settings");

			expect(response.status).toBe(200);
			expect(response.body.initial_balance).toBe("10000");
			expect(response.body.theme).toBe("dark");
		});

		it("設定がない場合は空オブジェクトを返す", async () => {
			const response = await request(app).get("/api/settings");

			expect(response.status).toBe(200);
			expect(response.body).toEqual({});
		});
	});

	describe("PUT /api/settings", () => {
		it("設定を更新できる", async () => {
			const response = await request(app).put("/api/settings").send({
				initial_balance: "20000",
				theme: "light",
			});

			expect(response.status).toBe(200);
			expect(response.body.success).toBe(true);

			// 更新されたか確認
			const settings = testDb
				.prepare("SELECT key, value FROM settings")
				.all() as { key: string; value: string }[];
			expect(settings).toHaveLength(2);
		});
	});
});
