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
import type { PasskeyRepository } from "../../repositories/authentication/passkey.repository.js";

export interface RpConfig {
	rpName: string;
	rpID: string;
	expectedOrigin: string;
}

// WebAuthn の RP（Relying Party）設定
// 本番環境では環境変数で上書きする
export const resolveRpConfig = (clientOrigin?: string): RpConfig => {
	const rpName = process.env.RP_NAME || "Homelab";
	const fallbackOrigin = `http://localhost:${process.env.VITE_PORT || 10110}`;
	const normalizedClientOrigin = clientOrigin?.trim() || "";

	const expectedOrigin =
		process.env.RP_ORIGIN || normalizedClientOrigin || fallbackOrigin;

	let derivedRpId = "localhost";
	try {
		derivedRpId = new URL(expectedOrigin).hostname;
	} catch {
		derivedRpId = "localhost";
	}

	const rpID = process.env.RP_ID || derivedRpId;

	return {
		rpName,
		rpID,
		expectedOrigin,
	};
};

/**
 * パスキー登録開始: チャレンジを発行してブラウザに返す
 */
export const beginRegistration = async (repo: PasskeyRepository) => {
	const existingPasskeys = await repo.getAllPasskeys();
	const { rpName, rpID } = resolveRpConfig();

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
			// ブラウザ内蔵認証器に限定せず、Bitwarden などの拡張提供パスキーも許可する
			residentKey: "preferred",
			userVerification: "required",
		},
	});

	await repo.saveChallenge("registration", options.challenge);
	return options;
};

/**
 * パスキー登録完了: ブラウザの応答を検証して公開鍵を保存
 */
export const finishRegistration = async (
	repo: PasskeyRepository,
	response: RegistrationResponseJSON,
	deviceName: string,
	rpConfig: RpConfig = resolveRpConfig(),
) => {
	const expectedChallenge = await repo.consumeChallenge("registration");
	if (!expectedChallenge) {
		throw new Error("チャレンジが見つかりません。再度登録を開始してください");
	}

	const { rpID, expectedOrigin } = rpConfig;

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

	await repo.insertPasskey({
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
export const beginAuthentication = async (repo: PasskeyRepository) => {
	const existingPasskeys = await repo.getAllPasskeys();
	const { rpID } = resolveRpConfig();

	const options = await generateAuthenticationOptions({
		rpID,
		allowCredentials: existingPasskeys.map((pk) => ({ id: pk.credential_id })),
		userVerification: "required",
	});

	await repo.saveChallenge("authentication", options.challenge);
	return options;
};

/**
 * パスキー認証完了: ブラウザの応答を検証してセッションを発行
 */
export const finishAuthentication = async (
	repo: PasskeyRepository,
	response: AuthenticationResponseJSON,
	rpConfig: RpConfig = resolveRpConfig(),
) => {
	const expectedChallenge = await repo.consumeChallenge("authentication");
	if (!expectedChallenge) {
		throw new Error("チャレンジが見つかりません。再度認証を開始してください");
	}

	const passkey = await repo.findPasskeyByCredentialId(response.id);
	if (!passkey) {
		throw new Error("登録されたパスキーが見つかりません");
	}

	const { rpID, expectedOrigin } = rpConfig;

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
	await repo.updateCounter(
		passkey.credential_id,
		verification.authenticationInfo.newCounter,
	);

	return { verified: true };
};

/**
 * パスキーが1件以上存在するか確認する
 */
export const passkeyExists = async (
	repo: PasskeyRepository,
): Promise<boolean> => {
	return repo.passkeyExists();
};

/**
 * 管理者コードを検証して初回パスキー登録を開始する
 * settingsテーブルの admin_code と照合し、一致した場合のみチャレンジを発行する
 */
export const beginInitialRegistration = async (
	repo: PasskeyRepository,
	adminCode: string,
	rpConfig: RpConfig = resolveRpConfig(),
) => {
	// パスキーが既に存在する場合は初回登録フローを使えない
	const exists = await repo.passkeyExists();
	if (exists) {
		throw new Error(
			"パスキーが既に存在します。通常の登録フローを使用してください",
		);
	}

	const code = await repo.getAdminCode();
	if (!code || code !== adminCode) {
		throw new Error("管理者番号が正しくありません");
	}

	return beginRegistrationWithConfig(repo, rpConfig);
};

/**
 * パスキー登録開始（RP設定を明示して実行）
 */
export const beginRegistrationWithConfig = async (
	repo: PasskeyRepository,
	rpConfig: RpConfig,
) => {
	const existingPasskeys = await repo.getAllPasskeys();
	const { rpName, rpID } = rpConfig;

	const options = await generateRegistrationOptions({
		rpName,
		rpID,
		userName: "homelab",
		userID: new TextEncoder().encode("homelab-user"),
		attestationType: "none",
		excludeCredentials: existingPasskeys.map((pk) => ({
			id: pk.credential_id,
		})),
		authenticatorSelection: {
			residentKey: "preferred",
			userVerification: "required",
		},
	});

	await repo.saveChallenge("registration", options.challenge);
	return options;
};

/**
 * パスキー認証開始（RP設定を明示して実行）
 */
export const beginAuthenticationWithConfig = async (
	repo: PasskeyRepository,
	rpConfig: RpConfig,
) => {
	const existingPasskeys = await repo.getAllPasskeys();
	const { rpID } = rpConfig;

	const options = await generateAuthenticationOptions({
		rpID,
		allowCredentials: existingPasskeys.map((pk) => ({ id: pk.credential_id })),
		userVerification: "required",
	});

	await repo.saveChallenge("authentication", options.challenge);
	return options;
};

/**
 * 登録済みパスキーの一覧を取得
 */
export const listPasskeys = async (repo: PasskeyRepository) => {
	return repo.listPasskeys();
};

/**
 * パスキーを削除
 */
export const removePasskey = async (repo: PasskeyRepository, id: number) => {
	await repo.removePasskey(id);
};
