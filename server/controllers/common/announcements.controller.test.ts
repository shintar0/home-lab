import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { settings } from "../../../db/schema/common.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import { getAnnouncements } from "./announcements.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/common/announcements", asyncHandler(getAnnouncements));
app.use(errorHandler);

describe("common.announcements.controller", () => {
	beforeEach(async () => {
		await db.delete(settings);
	});

	afterEach(async () => {
		await db.delete(settings);
	});

	describe("GET /api/common/announcements", () => {
		it("アクティブなアナウンスがない場合 → 空配列を返す", async () => {
			const res = await request(app).get("/api/common/announcements");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("Gmail OAuthエラーフラグが true の場合 → warningアナウンスを返す", async () => {
			await db.insert(settings).values({
				key: "notify.gmail_oauth_error_notified",
				value: "true",
			});

			const res = await request(app).get("/api/common/announcements");
			expect(res.status).toBe(200);
			expect(res.body).toHaveLength(1);
			expect(res.body[0]).toMatchObject({
				id: "gmail_oauth_error",
				level: "warning",
			});
			expect(res.body[0].message).toBeTruthy();
		});

		it("Gmail OAuthエラーフラグが false の場合 → 空配列を返す", async () => {
			await db.insert(settings).values({
				key: "notify.gmail_oauth_error_notified",
				value: "false",
			});

			const res = await request(app).get("/api/common/announcements");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});
	});
});
