import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { settings } from "../../../db/schema/common.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import * as pinController from "./pin.controller.js";

// テスト用 Express アプリ（PIN コントローラーのみ登録）
const app = express();
app.use(express.json());
app.get(
	"/api/authentication/status",
	asyncHandler(pinController.getAuthenticationStatus),
);
app.post("/api/authentication/pin/setup", asyncHandler(pinController.setupPin));
app.post(
	"/api/authentication/pin/verify",
	asyncHandler(pinController.verifyPin),
);
app.use(errorHandler);

const PIN_KEYS = ["auth.pin_hash", "auth.pin_salt"];

describe("authentication.pin.controller", () => {
	beforeEach(async () => {
		// テスト前に PIN 設定をクリア
		for (const key of PIN_KEYS) {
			await db
				.delete(settings)
				.where((await import("drizzle-orm")).eq(settings.key, key));
		}
	});

	afterEach(async () => {
		for (const key of PIN_KEYS) {
			await db
				.delete(settings)
				.where((await import("drizzle-orm")).eq(settings.key, key));
		}
	});

	describe("GET /api/authentication/status", () => {
		it("PIN 未設定の場合 pinConfigured:false を返す", async () => {
			const res = await request(app).get("/api/authentication/status");
			expect(res.status).toBe(200);
			expect(res.body.pinConfigured).toBe(false);
		});

		it("PIN 設定済みの場合 pinConfigured:true を返す", async () => {
			await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "12345678" });

			const res = await request(app).get("/api/authentication/status");
			expect(res.status).toBe(200);
			expect(res.body.pinConfigured).toBe(true);
		});
	});

	describe("POST /api/authentication/pin/setup", () => {
		it("有効な PIN を設定できる", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "1234" });
			expect(res.status).toBe(201);
			expect(res.body.success).toBe(true);
		});

		it("8 桁の PIN を設定できる", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "12345678" });
			expect(res.status).toBe(201);
		});

		it("3 桁以下の PIN は 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "123" });
			expect(res.status).toBe(400);
		});

		it("9 桁以上の PIN は 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "123456789" });
			expect(res.status).toBe(400);
		});

		it("数字以外の PIN は 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "abcd" });
			expect(res.status).toBe(400);
		});

		it("リクエストボディなしは 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/setup")
				.send({});
			expect(res.status).toBe(400);
		});

		it("既存の PIN を上書き更新できる", async () => {
			await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "1234" });
			const res = await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "5678" });
			expect(res.status).toBe(201);
		});
	});

	describe("POST /api/authentication/pin/verify", () => {
		beforeEach(async () => {
			// テスト用に PIN を事前設定
			await request(app)
				.post("/api/authentication/pin/setup")
				.send({ pin: "1234" });
		});

		it("正しい PIN でセッショントークンを返す", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/verify")
				.send({ pin: "1234" });
			expect(res.status).toBe(200);
			expect(res.body.sessionToken).toBeTypeOf("string");
			// JWT 形式（3 つの部分がドットで区切られている）
			expect(res.body.sessionToken.split(".").length).toBe(3);
		});

		it("誤った PIN は 401 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/verify")
				.send({ pin: "9999" });
			expect(res.status).toBe(401);
		});

		it("無効なフォーマットの PIN は 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/pin/verify")
				.send({ pin: "abc" });
			expect(res.status).toBe(400);
		});
	});
});
