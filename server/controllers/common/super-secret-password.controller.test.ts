import { eq } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { settings } from "../../../db/schema/common.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import * as superSecretPasswordController from "./super-secret-password.controller.js";

// テスト用 Express アプリ（スーパーシークレットパスワードコントローラーのみ登録）
const app = express();
app.use(express.json());
app.get(
	"/api/common/super-secret-password/status",
	asyncHandler(superSecretPasswordController.getSuperSecretPasswordStatus),
);
app.post(
	"/api/common/super-secret-password/setup",
	asyncHandler(superSecretPasswordController.setupSuperSecretPassword),
);
app.post(
	"/api/common/super-secret-password/verify",
	asyncHandler(superSecretPasswordController.verifySuperSecretPassword),
);
app.use(errorHandler);

const PASSWORD_KEYS = [
	"auth.super_secret_password_hash",
	"auth.super_secret_password_salt",
];

describe("common.super-secret-password.controller", () => {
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

	describe("GET /api/common/super-secret-password/status", () => {
		it("未設定の場合 configured:false を返す", async () => {
			const res = await request(app).get(
				"/api/common/super-secret-password/status",
			);
			expect(res.status).toBe(200);
			expect(res.body.configured).toBe(false);
		});

		it("設定済みの場合 configured:true を返す", async () => {
			await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "mysecret" });

			const res = await request(app).get(
				"/api/common/super-secret-password/status",
			);
			expect(res.status).toBe(200);
			expect(res.body.configured).toBe(true);
		});
	});

	describe("POST /api/common/super-secret-password/setup", () => {
		it("有効なパスワードを設定できる", async () => {
			const res = await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "secret123" });
			expect(res.status).toBe(201);
			expect(res.body.success).toBe(true);
		});

		it("3 文字以下のパスワードは 400 エラー", async () => {
			const res = await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "abc" });
			expect(res.status).toBe(400);
		});

		it("パスワード未設定時に currentPassword なしで変更できる", async () => {
			const res = await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "newsecret" });
			expect(res.status).toBe(201);
		});

		it("設定済みパスワードを正しい currentPassword で変更できる", async () => {
			await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "oldsecret" });

			const res = await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "newsecret", currentPassword: "oldsecret" });
			expect(res.status).toBe(201);
		});

		it("設定済みパスワードで currentPassword を省略すると 401 エラー", async () => {
			await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "oldsecret" });

			const res = await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "newsecret" });
			expect(res.status).toBe(401);
		});

		it("設定済みパスワードを誤った currentPassword で変更しようとすると 401 エラー", async () => {
			await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "oldsecret" });

			const res = await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "newsecret", currentPassword: "wrongsecret" });
			expect(res.status).toBe(401);
		});
	});

	describe("POST /api/common/super-secret-password/verify", () => {
		it("正しいパスワードで 200 を返す", async () => {
			await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "correctsecret" });

			const res = await request(app)
				.post("/api/common/super-secret-password/verify")
				.send({ password: "correctsecret" });
			expect(res.status).toBe(200);
			expect(res.body.match).toBe(true);
		});

		it("誤ったパスワードで match:false を返す", async () => {
			await request(app)
				.post("/api/common/super-secret-password/setup")
				.send({ password: "correctsecret" });

			const res = await request(app)
				.post("/api/common/super-secret-password/verify")
				.send({ password: "wrongsecret" });
			expect(res.status).toBe(200);
			expect(res.body.match).toBe(false);
		});

		it("パスワード未設定時に検証すると match:false を返す", async () => {
			const res = await request(app)
				.post("/api/common/super-secret-password/verify")
				.send({ password: "anypassword" });
			expect(res.status).toBe(200);
			expect(res.body.match).toBe(false);
		});

		it("空のパスワードで 400 エラー", async () => {
			const res = await request(app)
				.post("/api/common/super-secret-password/verify")
				.send({ password: "" });
			expect(res.status).toBe(400);
		});
	});
});
