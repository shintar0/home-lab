import { describe, expect, it, vi } from "vitest";
import type { PasskeyRepository } from "../../repositories/authentication/passkey.repository.js";
import {
	beginAuthentication,
	beginInitialRegistration,
	beginRegistration,
	finishAuthentication,
	finishRegistration,
	listPasskeys,
	passkeyExists,
	removePasskey,
} from "./passkey.service.js";

/** WebAuthn ライブラリをモック化する */
vi.mock("@simplewebauthn/server", () => ({
	generateRegistrationOptions: vi.fn().mockResolvedValue({
		challenge: "test-registration-challenge",
		rp: { name: "Homelab", id: "localhost" },
	}),
	generateAuthenticationOptions: vi.fn().mockResolvedValue({
		challenge: "test-authentication-challenge",
		rpId: "localhost",
	}),
	verifyRegistrationResponse: vi.fn().mockResolvedValue({
		verified: true,
		registrationInfo: {
			credential: {
				id: "cred-id-abc",
				publicKey: new Uint8Array([1, 2, 3]),
				counter: 0,
			},
		},
	}),
	verifyAuthenticationResponse: vi.fn().mockResolvedValue({
		verified: true,
		authenticationInfo: { newCounter: 1 },
	}),
}));

/** モック用のパスキーデータ */
const makePasskey = (
	overrides: Partial<{
		id: number;
		credential_id: string;
		public_key: string;
		counter: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	credential_id: "cred-id-abc",
	public_key: Buffer.from([1, 2, 3]).toString("base64"),
	counter: 0,
	name: "テストデバイス",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの PasskeyRepository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<PasskeyRepository> = {},
): PasskeyRepository => ({
	getAllPasskeys: vi.fn().mockResolvedValue([]),
	saveChallenge: vi.fn().mockResolvedValue(undefined),
	consumeChallenge: vi.fn().mockResolvedValue(null),
	insertPasskey: vi.fn().mockResolvedValue(undefined),
	findPasskeyByCredentialId: vi.fn().mockResolvedValue(undefined),
	updateCounter: vi.fn().mockResolvedValue(undefined),
	passkeyExists: vi.fn().mockResolvedValue(false),
	getAdminCode: vi.fn().mockResolvedValue(undefined),
	listPasskeys: vi.fn().mockResolvedValue([]),
	removePasskey: vi.fn().mockResolvedValue(undefined),
	...overrides,
});

// ----------------------------------------------------------------
// beginRegistration
// ----------------------------------------------------------------
describe("beginRegistration", () => {
	it("登録チャレンジを発行して options を返す", async () => {
		const repo = mockRepo({ getAllPasskeys: vi.fn().mockResolvedValue([]) });
		const result = await beginRegistration(repo);
		expect(result.challenge).toBe("test-registration-challenge");
		// チャレンジが保存されること
		expect(repo.saveChallenge).toHaveBeenCalledWith(
			"registration",
			"test-registration-challenge",
		);
	});

	it("既存パスキーがある場合は excludeCredentials に渡す", async () => {
		const { generateRegistrationOptions } = await import(
			"@simplewebauthn/server"
		);
		const passkey = makePasskey({ credential_id: "existing-cred" });
		const repo = mockRepo({
			getAllPasskeys: vi.fn().mockResolvedValue([passkey]),
		});
		await beginRegistration(repo);
		expect(generateRegistrationOptions).toHaveBeenCalledWith(
			expect.objectContaining({
				excludeCredentials: [{ id: "existing-cred" }],
			}),
		);
	});
});

// ----------------------------------------------------------------
// finishRegistration
// ----------------------------------------------------------------
describe("finishRegistration", () => {
	it("検証成功後にパスキーを保存して { verified: true } を返す", async () => {
		const repo = mockRepo({
			consumeChallenge: vi
				.fn()
				.mockResolvedValue("test-registration-challenge"),
		});
		const mockResponse = { id: "cred-id-abc" } as Parameters<
			typeof finishRegistration
		>[1];
		const result = await finishRegistration(repo, mockResponse, "My Device");
		expect(result).toEqual({ verified: true });
		expect(repo.insertPasskey).toHaveBeenCalledWith(
			expect.objectContaining({
				credential_id: "cred-id-abc",
				name: "My Device",
			}),
		);
	});

	it("チャレンジが存在しない場合はエラーをスロー", async () => {
		const repo = mockRepo({
			consumeChallenge: vi.fn().mockResolvedValue(null),
		});
		const mockResponse = {} as Parameters<typeof finishRegistration>[1];
		await expect(
			finishRegistration(repo, mockResponse, "My Device"),
		).rejects.toThrow("チャレンジが見つかりません");
	});
});

// ----------------------------------------------------------------
// beginAuthentication
// ----------------------------------------------------------------
describe("beginAuthentication", () => {
	it("認証チャレンジを発行して options を返す", async () => {
		const repo = mockRepo({ getAllPasskeys: vi.fn().mockResolvedValue([]) });
		const result = await beginAuthentication(repo);
		expect(result.challenge).toBe("test-authentication-challenge");
		// チャレンジが保存されること
		expect(repo.saveChallenge).toHaveBeenCalledWith(
			"authentication",
			"test-authentication-challenge",
		);
	});
});

// ----------------------------------------------------------------
// finishAuthentication
// ----------------------------------------------------------------
describe("finishAuthentication", () => {
	it("検証成功後にカウンターを更新して { verified: true } を返す", async () => {
		const passkey = makePasskey({ credential_id: "cred-id-abc", counter: 0 });
		const repo = mockRepo({
			consumeChallenge: vi
				.fn()
				.mockResolvedValue("test-authentication-challenge"),
			findPasskeyByCredentialId: vi.fn().mockResolvedValue(passkey),
		});
		const mockResponse = { id: "cred-id-abc" } as Parameters<
			typeof finishAuthentication
		>[1];
		const result = await finishAuthentication(repo, mockResponse);
		expect(result).toEqual({ verified: true });
		// カウンターが更新されること
		expect(repo.updateCounter).toHaveBeenCalledWith("cred-id-abc", 1);
	});

	it("チャレンジが存在しない場合はエラーをスロー", async () => {
		const repo = mockRepo({
			consumeChallenge: vi.fn().mockResolvedValue(null),
		});
		const mockResponse = { id: "cred-id-abc" } as Parameters<
			typeof finishAuthentication
		>[1];
		await expect(finishAuthentication(repo, mockResponse)).rejects.toThrow(
			"チャレンジが見つかりません",
		);
	});

	it("パスキーが見つからない場合はエラーをスロー", async () => {
		const repo = mockRepo({
			consumeChallenge: vi
				.fn()
				.mockResolvedValue("test-authentication-challenge"),
			findPasskeyByCredentialId: vi.fn().mockResolvedValue(undefined),
		});
		const mockResponse = { id: "unknown-cred" } as Parameters<
			typeof finishAuthentication
		>[1];
		await expect(finishAuthentication(repo, mockResponse)).rejects.toThrow(
			"登録されたパスキーが見つかりません",
		);
	});
});

// ----------------------------------------------------------------
// passkeyExists
// ----------------------------------------------------------------
describe("passkeyExists", () => {
	it("パスキーが存在する場合は true を返す", async () => {
		const repo = mockRepo({ passkeyExists: vi.fn().mockResolvedValue(true) });
		const result = await passkeyExists(repo);
		expect(result).toBe(true);
	});

	it("パスキーが存在しない場合は false を返す", async () => {
		const repo = mockRepo({ passkeyExists: vi.fn().mockResolvedValue(false) });
		const result = await passkeyExists(repo);
		expect(result).toBe(false);
	});
});

// ----------------------------------------------------------------
// beginInitialRegistration
// ----------------------------------------------------------------
describe("beginInitialRegistration", () => {
	it("パスキー未登録かつ管理者コードが正しい場合は登録を開始する", async () => {
		const repo = mockRepo({
			passkeyExists: vi.fn().mockResolvedValue(false),
			getAdminCode: vi.fn().mockResolvedValue("correct-code"),
			getAllPasskeys: vi.fn().mockResolvedValue([]),
		});
		const result = await beginInitialRegistration(repo, "correct-code");
		expect(result.challenge).toBe("test-registration-challenge");
	});

	it("パスキーが既に存在する場合はエラーをスロー", async () => {
		const repo = mockRepo({ passkeyExists: vi.fn().mockResolvedValue(true) });
		await expect(beginInitialRegistration(repo, "any-code")).rejects.toThrow(
			"パスキーが既に存在します",
		);
	});

	it("管理者コードが一致しない場合はエラーをスロー", async () => {
		const repo = mockRepo({
			passkeyExists: vi.fn().mockResolvedValue(false),
			getAdminCode: vi.fn().mockResolvedValue("correct-code"),
		});
		await expect(beginInitialRegistration(repo, "wrong-code")).rejects.toThrow(
			"管理者番号が正しくありません",
		);
	});

	it("管理者コードが未設定の場合はエラーをスロー", async () => {
		const repo = mockRepo({
			passkeyExists: vi.fn().mockResolvedValue(false),
			getAdminCode: vi.fn().mockResolvedValue(undefined),
		});
		await expect(beginInitialRegistration(repo, "any-code")).rejects.toThrow(
			"管理者番号が正しくありません",
		);
	});
});

// ----------------------------------------------------------------
// listPasskeys
// ----------------------------------------------------------------
describe("listPasskeys", () => {
	it("登録済みパスキー一覧を返す", async () => {
		const list = [{ id: 1, name: "デバイス1", createdAt: new Date() }];
		const repo = mockRepo({ listPasskeys: vi.fn().mockResolvedValue(list) });
		const result = await listPasskeys(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("デバイス1");
	});
});

// ----------------------------------------------------------------
// removePasskey
// ----------------------------------------------------------------
describe("removePasskey", () => {
	it("パスキーを削除する", async () => {
		const repo = mockRepo({
			removePasskey: vi.fn().mockResolvedValue(undefined),
		});
		await removePasskey(repo, 1);
		expect(repo.removePasskey).toHaveBeenCalledWith(1);
	});
});
