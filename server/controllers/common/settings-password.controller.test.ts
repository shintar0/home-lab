import { eq } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { settings } from "../../../db/schema/common.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import * as settingsPasswordController from "./settings-password.controller.js";

// テスト用 Express アプリ（設定パスワードコントローラーのみ登録）
const app = express();
app.use(express.json());
app.get(
	"/api/common/settings-password/status",
	asyncHandler(settingsPasswordController.getSettingsPasswordStatus),
);
app.post(
	"/api/common/settings-password/setup",
	asyncHandler(settingsPasswordController.setupSettingsPassword),
);
app.post(
	"/api/common/settings-password/verify",
	asyncHandler(settingsPasswordController.verifySettingsPassword),
);
app.use(errorHandler);

const PASSWORD_KEYS = [
	"auth.settings_password_hash",
	"auth.settings_password_salt",
];

describe("common.settings-password.controller", () => {
	beforeEach(async () => {
		for (const key of PASSWORD_KEYS) {
			await db.delete(settings).where(eq(settings.key, key));
		}
	});

	afterEach(async () => {
		for (const key of PASSWORD_KEYS) {
			await db.delete(settings).where(eq(settings.key, key));
		}
	});

	describe("GET /api/common/settings-password/status", () => {
		it("未設定の場合 configured:false を返す", async () => {
			const res = await request(app).get(
				"/api/common/settings-password/status",
			);
			expect(res.status).toBe(200);
			expect(res.body.configured).toBe(false);
		});

		it("設定済みの場合 configured:true を返す", async () => {
			await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "mypassword" });

			const res = await request(app).get(
				"/api/common/settings-password/status",
			);
			expect(res.status).toBe(200);
			expect(res.body.configured).toBe(true);
		});
	});

	describe("POST /api/common/settings-password/setup", () => {
		it("有効なパスワードを設定できる", async () => {
			const res = await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "password123" });
			expect(res.status).toBe(201);
			expect(res.body.success).toBe(true);
		});

		it("3 文字以下のパスワードは 400 エラー", async () => {
			const res = await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "abc" });
			expect(res.status).toBe(400);
		});

		it("パスワード未設定時に currentPassword なしで変更できる", async () => {
			const res = await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "newpassword" });
			expect(res.status).toBe(201);
		});

		it("設定済みパスワードを正しい currentPassword で変更できる", async () => {
			await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "oldpassword" });

			const res = await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "newpassword", currentPassword: "oldpassword" });
			expect(res.status).toBe(201);
		});

		it("設定済みパスワードを誤った currentPassword で変更しようとすると 401 エラー", async () => {
			await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "oldpassword" });

			const res = await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "newpassword", currentPassword: "wrongpassword" });
			expect(res.status).toBe(401);
		});

		it("設定済みパスワードで currentPassword を省略すると 401 エラー", async () => {
			await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "oldpassword" });

			const res = await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "newpassword" });
			expect(res.status).toBe(401);
		});
	});

	describe("POST /api/common/settings-password/verify", () => {
		it("正しいパスワードで 200 を返す", async () => {
			await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "correctpassword" });

			const res = await request(app)
				.post("/api/common/settings-password/verify")
				.send({ password: "correctpassword" });
			expect(res.status).toBe(200);
			expect(res.body.match).toBe(true);
		});

		it("誤ったパスワードで match:false を返す", async () => {
			await request(app)
				.post("/api/common/settings-password/setup")
				.send({ password: "correctpassword" });

			const res = await request(app)
				.post("/api/common/settings-password/verify")
				.send({ password: "wrongpassword" });
			expect(res.status).toBe(200);
			expect(res.body.match).toBe(false);
		});

		it("パスワード未設定時に検証すると match:false を返す", async () => {
			const res = await request(app)
				.post("/api/common/settings-password/verify")
				.send({ password: "anypassword" });
			expect(res.status).toBe(200);
			expect(res.body.match).toBe(false);
		});

		it("空のパスワードで 400 エラー", async () => {
			const res = await request(app)
				.post("/api/common/settings-password/verify")
				.send({ password: "" });
			expect(res.status).toBe(400);
		});
	});
});
