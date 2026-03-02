import { eq } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { authChallenges, passkeys } from "../../../db/schema/authentication.js";
import { settings } from "../../../db/schema/common.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import * as passkeyController from "./passkey.controller.js";

// テスト用 Express アプリ
const app = express();
app.use(express.json());
app.get(
	"/api/authentication/passkey/exists",
	asyncHandler(passkeyController.checkPasskeyExists),
);
app.get(
	"/api/authentication/passkey/register/begin",
	asyncHandler(passkeyController.beginRegister),
);
app.post(
	"/api/authentication/passkey/register/finish",
	asyncHandler(passkeyController.finishRegister),
);
app.post(
	"/api/authentication/passkey/register/begin-initial",
	asyncHandler(passkeyController.beginInitialRegister),
);
app.get(
	"/api/authentication/passkey/verify/begin",
	asyncHandler(passkeyController.beginVerify),
);
app.post(
	"/api/authentication/passkey/verify/finish",
	asyncHandler(passkeyController.finishVerify),
);
app.get(
	"/api/authentication/passkey",
	asyncHandler(passkeyController.listPasskeys),
);
app.delete(
	"/api/authentication/passkey/:id",
	asyncHandler(passkeyController.deletePasskey),
);
app.use(errorHandler);

describe("authentication.passkey.controller", () => {
	beforeEach(async () => {
		// チャレンジも DB に保存するようになったため一緒にクリーンアップする
		await db.delete(authChallenges);
		await db.delete(passkeys);
		// 初回登録テストが自己完結するよう admin_code を常に保証する
		await db
			.insert(settings)
			.values({ key: "admin_code", value: "0147" })
			.onConflictDoUpdate({
				target: settings.key,
				set: { value: "0147" },
			});
	});

	describe("GET /api/authentication/passkey/exists - パスキー存在確認", () => {
		it("パスキーがない場合は exists: false を返す", async () => {
			const res = await request(app).get("/api/authentication/passkey/exists");
			expect(res.status).toBe(200);
			expect(res.body).toEqual({ exists: false });
		});

		it("パスキーがある場合は exists: true を返す", async () => {
			await db.insert(passkeys).values({
				credential_id: "test-cred",
				public_key: "dGVzdA==",
				counter: 0,
				name: "Test",
			});
			const res = await request(app).get("/api/authentication/passkey/exists");
			expect(res.status).toBe(200);
			expect(res.body).toEqual({ exists: true });
		});
	});

	describe("POST /api/authentication/passkey/register/begin-initial - 初回登録チャレンジ発行", () => {
		it("正しい管理者番号で WebAuthn 登録オプションを返す", async () => {
			const res = await request(app)
				.post("/api/authentication/passkey/register/begin-initial")
				.send({ adminCode: "0147" });
			expect(res.status).toBe(200);
			expect(res.body.challenge).toBeTypeOf("string");
			expect(res.body.rp).toBeDefined();
		});

		it("誤った管理者番号は 401 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/passkey/register/begin-initial")
				.send({ adminCode: "9999" });
			expect(res.status).toBe(401);
		});

		it("4 桁でない管理者番号は 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/passkey/register/begin-initial")
				.send({ adminCode: "12" });
			expect(res.status).toBe(400);
		});

		it("パスキーが既に存在する場合は 400 エラー", async () => {
			await db.insert(passkeys).values({
				credential_id: "existing-cred",
				public_key: "dGVzdA==",
				counter: 0,
				name: "Existing",
			});
			const res = await request(app)
				.post("/api/authentication/passkey/register/begin-initial")
				.send({ adminCode: "0147" });
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/authentication/passkey - パスキー一覧", () => {
		it("登録なしの場合は空配列を返す", async () => {
			const res = await request(app).get("/api/authentication/passkey");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("登録済みパスキーの一覧を返す", async () => {
			await db.insert(passkeys).values({
				credential_id: "test-credential-id",
				public_key: "dGVzdA==",
				counter: 0,
				name: "Test Device",
			});

			const res = await request(app).get("/api/authentication/passkey");
			expect(res.status).toBe(200);
			expect(res.body).toHaveLength(1);
			expect(res.body[0].name).toBe("Test Device");
			// 公開鍵・カウンターなどの機密情報は含まない
			expect(res.body[0].credentialId).toBeUndefined();
			expect(res.body[0].publicKey).toBeUndefined();
		});
	});

	describe("DELETE /api/authentication/passkey/:id - パスキー削除", () => {
		it("指定 ID のパスキーを削除できる", async () => {
			const [inserted] = await db
				.insert(passkeys)
				.values({
					credential_id: "test-credential-id",
					public_key: "dGVzdA==",
					counter: 0,
					name: "Test Device",
				})
				.returning();

			const res = await request(app).delete(
				`/api/authentication/passkey/${inserted.id}`,
			);
			expect(res.status).toBe(204);

			const remaining = await db
				.select()
				.from(passkeys)
				.where(eq(passkeys.id, inserted.id));
			expect(remaining).toHaveLength(0);
		});

		it("無効な ID は 400 エラー", async () => {
			const res = await request(app).delete(
				"/api/authentication/passkey/invalid",
			);
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/authentication/passkey/register/begin - 登録チャレンジ発行", () => {
		it("WebAuthn 登録オプションを返す", async () => {
			const res = await request(app).get(
				"/api/authentication/passkey/register/begin",
			);
			expect(res.status).toBe(200);
			// WebAuthn の登録オプションに必須フィールドが含まれていることを確認
			expect(res.body.challenge).toBeTypeOf("string");
			expect(res.body.rp).toBeDefined();
			expect(res.body.user).toBeDefined();
		});

		it("チャレンジを DB に保存する", async () => {
			const res = await request(app).get(
				"/api/authentication/passkey/register/begin",
			);
			expect(res.status).toBe(200);

			// レスポンスのチャレンジが DB に保存されていることを確認
			const [row] = await db
				.select()
				.from(authChallenges)
				.where(eq(authChallenges.key, "registration"));
			expect(row).toBeDefined();
			expect(row.value).toBe(res.body.challenge);
			expect(row.expires_at.getTime()).toBeGreaterThan(Date.now());
		});
	});

	describe("POST /api/authentication/passkey/register/finish - 登録レスポンス検証", () => {
		it("無効なリクエストボディは 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/passkey/register/finish")
				.send({ invalid: "data" });
			expect(res.status).toBe(400);
		});

		it("チャレンジが DB に存在しない場合は 500 エラー", async () => {
			// begin を呼ばずに finish だけ送信
			const res = await request(app)
				.post("/api/authentication/passkey/register/finish")
				.send({ response: {} });
			expect(res.status).toBe(500);
		});

		it("期限切れのチャレンジは 500 エラー", async () => {
			// 過去の日時で期限切れチャレンジを直接挿入
			await db.insert(authChallenges).values({
				key: "registration",
				value: "expired-challenge-value",
				expires_at: new Date(Date.now() - 1000),
			});
			const res = await request(app)
				.post("/api/authentication/passkey/register/finish")
				.send({ response: {} });
			expect(res.status).toBe(500);
		});
	});

	describe("GET /api/authentication/passkey/verify/begin - 認証チャレンジ発行", () => {
		it("パスキーなしでもオプションを返す", async () => {
			const res = await request(app).get(
				"/api/authentication/passkey/verify/begin",
			);
			expect(res.status).toBe(200);
			expect(res.body.challenge).toBeTypeOf("string");
		});

		it("チャレンジを DB に保存する", async () => {
			const res = await request(app).get(
				"/api/authentication/passkey/verify/begin",
			);
			expect(res.status).toBe(200);

			// レスポンスのチャレンジが DB に保存されていることを確認
			const [row] = await db
				.select()
				.from(authChallenges)
				.where(eq(authChallenges.key, "authentication"));
			expect(row).toBeDefined();
			expect(row.value).toBe(res.body.challenge);
			expect(row.expires_at.getTime()).toBeGreaterThan(Date.now());
		});
	});

	describe("POST /api/authentication/passkey/verify/finish - 認証レスポンス検証", () => {
		it("無効なリクエストボディは 400 エラー", async () => {
			const res = await request(app)
				.post("/api/authentication/passkey/verify/finish")
				.send({ invalid: "data" });
			expect(res.status).toBe(400);
		});

		it("チャレンジが DB に存在しない場合は 500 エラー", async () => {
			// begin を呼ばずに finish だけ送信
			const res = await request(app)
				.post("/api/authentication/passkey/verify/finish")
				.send({ response: {} });
			expect(res.status).toBe(500);
		});

		it("期限切れのチャレンジは 500 エラー", async () => {
			// 過去の日時で期限切れチャレンジを直接挿入
			await db.insert(authChallenges).values({
				key: "authentication",
				value: "expired-challenge-value",
				expires_at: new Date(Date.now() - 1000),
			});
			const res = await request(app)
				.post("/api/authentication/passkey/verify/finish")
				.send({ response: {} });
			expect(res.status).toBe(500);
		});
	});
});
