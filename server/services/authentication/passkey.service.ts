import type {
	AuthenticationResponseJSON,
	RegistrationResponseJSON,
} from "@simplewebauthn/server";
import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { eq } from "drizzle-orm";
import { authChallenges, passkeys } from "../../../db/schema/authentication.js";
import { settings } from "../../../db/schema/common.js";

type Db = typeof import("../../db.js").db;

// WebAuthn の RP（Relying Party）設定
// 本番環境では環境変数で上書きする
const getRpConfig = () => ({
	rpName: process.env.RP_NAME || "Homelab",
	rpID: process.env.RP_ID || "localhost",
	expectedOrigin:
		process.env.RP_ORIGIN ||
		`http://localhost:${process.env.VITE_PORT || 5173}`,
});

// チャレンジの有効期限（5 分）
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

/**
 * チャレンジを DB に保存する
 * インメモリ Map はマシン再起動で消えるため DB に永続化する
 */
const saveChallenge = async (
	db: Db,
	key: "registration" | "authentication",
	value: string,
) => {
	const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);
	await db
		.insert(authChallenges)
		.values({ key, value, expires_at: expiresAt })
		.onConflictDoUpdate({
			target: authChallenges.key,
			set: { value, expires_at: expiresAt },
		});
};

/**
 * DB からチャレンジを取得して削除する（一度しか使えない）
 */
const consumeChallenge = async (
	db: Db,
	key: "registration" | "authentication",
): Promise<string | null> => {
	const [row] = await db
		.select()
		.from(authChallenges)
		.where(eq(authChallenges.key, key));

	if (!row) return null;

	// 有効期限チェック
	if (row.expires_at < new Date()) {
		await db.delete(authChallenges).where(eq(authChallenges.key, key));
		return null;
	}

	// 使用後は削除（リプレイ防止）
	await db.delete(authChallenges).where(eq(authChallenges.key, key));
	return row.value;
};

/**
 * パスキー登録開始: チャレンジを発行してブラウザに返す
 */
export const beginRegistration = async (db: Db) => {
	const existingPasskeys = await db.select().from(passkeys);
	const { rpName, rpID } = getRpConfig();

	const options = await generateRegistrationOptions({
		rpName,
		rpID,
		// 個人アプリのため固定ユーザー ID を使用
		userName: "homelab",
		userID: new TextEncoder().encode("homelab-user"),
		attestationType: "none",
		excludeCredentials: existingPasskeys.map((pk) => ({
			id: pk.credential_id,
		})),
		authenticatorSelection: {
			// プラットフォーム認証器（Face ID / Touch ID / Windows Hello 等）のみ使用
			authenticatorAttachment: "platform",
			requireResidentKey: false,
			userVerification: "required",
		},
	});

	await saveChallenge(db, "registration", options.challenge);
	return options;
};

/**
 * パスキー登録完了: ブラウザの応答を検証して公開鍵を保存
 */
export const finishRegistration = async (
	db: Db,
	response: RegistrationResponseJSON,
	deviceName: string,
) => {
	const expectedChallenge = await consumeChallenge(db, "registration");
	if (!expectedChallenge) {
		throw new Error("チャレンジが見つかりません。再度登録を開始してください");
	}

	const { rpID, expectedOrigin } = getRpConfig();

	const verification = await verifyRegistrationResponse({
		response,
		expectedChallenge,
		expectedOrigin,
		expectedRPID: rpID,
	});

	if (!verification.verified || !verification.registrationInfo) {
		throw new Error("WebAuthn 登録の検証に失敗しました");
	}

	const { credential } = verification.registrationInfo;

	await db.insert(passkeys).values({
		credential_id: credential.id,
		// 公開鍵を base64 文字列として保存
		public_key: Buffer.from(credential.publicKey).toString("base64"),
		counter: credential.counter,
		name: deviceName,
	});

	return { verified: true };
};

/**
 * パスキー認証開始: チャレンジを発行してブラウザに返す
 */
export const beginAuthentication = async (db: Db) => {
	const existingPasskeys = await db.select().from(passkeys);
	const { rpID } = getRpConfig();

	const options = await generateAuthenticationOptions({
		rpID,
		allowCredentials: existingPasskeys.map((pk) => ({
			id: pk.credential_id,
		})),
		userVerification: "required",
	});

	await saveChallenge(db, "authentication", options.challenge);
	return options;
};

/**
 * パスキー認証完了: ブラウザの応答を検証してセッションを発行
 */
export const finishAuthentication = async (
	db: Db,
	response: AuthenticationResponseJSON,
) => {
	const expectedChallenge = await consumeChallenge(db, "authentication");
	if (!expectedChallenge) {
		throw new Error("チャレンジが見つかりません。再度認証を開始してください");
	}

	const [passkey] = await db
		.select()
		.from(passkeys)
		.where(eq(passkeys.credential_id, response.id));

	if (!passkey) {
		throw new Error("登録されたパスキーが見つかりません");
	}

	const { rpID, expectedOrigin } = getRpConfig();

	const verification = await verifyAuthenticationResponse({
		response,
		expectedChallenge,
		expectedOrigin,
		expectedRPID: rpID,
		credential: {
			id: passkey.credential_id,
			publicKey: new Uint8Array(Buffer.from(passkey.public_key, "base64")),
			counter: passkey.counter,
		},
	});

	if (!verification.verified) {
		throw new Error("WebAuthn 認証の検証に失敗しました");
	}

	// リプレイ攻撃防止のためカウンターを更新
	await db
		.update(passkeys)
		.set({ counter: verification.authenticationInfo.newCounter })
		.where(eq(passkeys.credential_id, passkey.credential_id));

	return { verified: true };
};

/**
 * パスキーが1件以上存在するか確認する
 */
export const passkeyExists = async (db: Db): Promise<boolean> => {
	const rows = await db.select({ id: passkeys.id }).from(passkeys).limit(1);
	return rows.length > 0;
};

/**
 * 管理者コードを検証して初回パスキー登録を開始する
 * settingsテーブルの admin_code と照合し、一致した場合のみチャレンジを発行する
 */
export const beginInitialRegistration = async (db: Db, adminCode: string) => {
	// パスキーが既に存在する場合は初回登録フローを使えない
	const exists = await passkeyExists(db);
	if (exists) {
		throw new Error(
			"パスキーが既に存在します。通常の登録フローを使用してください",
		);
	}

	// settingsテーブルから管理者コードを取得して照合する
	const [row] = await db
		.select({ value: settings.value })
		.from(settings)
		.where(eq(settings.key, "admin_code"));

	if (!row || row.value !== adminCode) {
		throw new Error("管理者番号が正しくありません");
	}

	return beginRegistration(db);
};

/**
 * 登録済みパスキーの一覧を取得
 */
export const listPasskeys = async (db: Db) => {
	return db
		.select({
			id: passkeys.id,
			name: passkeys.name,
			createdAt: passkeys.created_at,
		})
		.from(passkeys);
};

/**
 * パスキーを削除
 */
export const removePasskey = async (db: Db, id: number) => {
	await db.delete(passkeys).where(eq(passkeys.id, id));
};
