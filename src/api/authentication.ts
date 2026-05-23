import type {
	PublicKeyCredentialCreationOptionsJSON,
	PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import {
	startAuthentication,
	startRegistration,
} from "@simplewebauthn/browser";
import { request } from "./client.js";

const getClientOriginHeader = (): Record<string, string> => ({
	"X-Client-Origin": window.location.origin,
});

/**
 * パスキー実行前にブラウザ要件を確認する
 * WebAuthn は HTTPS か localhost のセキュアコンテキストでのみ動作する
 */
const assertPasskeyAvailable = () => {
	if (!window.isSecureContext && window.location.hostname !== "localhost") {
		throw new Error(
			`パスキーは HTTPS または localhost でのみ利用できます。（現在: ${window.location.origin}）`,
		);
	}

	if (typeof window.PublicKeyCredential === "undefined") {
		throw new Error("このブラウザはパスキーに対応していません。");
	}
};

/** セッショントークンのレスポンス型 */
type SessionTokenResponse = {
	sessionToken: string;
};

/** パスキー一覧エントリ型 */
type PasskeyItem = {
	id: number;
	name: string;
	createdAt: string;
};

/** パスキー存在確認レスポンス型 */
type PasskeyExistsResponse = {
	exists: boolean;
};

/**
 * パスキーが1件以上登録されているか確認する（認証不要）
 */
export const fetchPasskeyExists = () =>
	request<PasskeyExistsResponse>("/authentication/passkey/exists");

/**
 * 管理者コードを検証して初回パスキー登録を実行する（2ステップ）
 * @param adminCode 4桁の管理者番号
 * @param deviceName デバイスの識別名
 */
export const registerInitialPasskey = async (
	adminCode: string,
	deviceName: string,
): Promise<void> => {
	assertPasskeyAvailable();

	// 管理者コードを送信してチャレンジ（WebAuthn Options）を取得
	const options = await request<PublicKeyCredentialCreationOptionsJSON>(
		"/authentication/passkey/register/begin-initial",
		{
			method: "POST",
			headers: getClientOriginHeader(),
			body: JSON.stringify({ adminCode }),
		},
	);

	// ブラウザの WebAuthn API を呼び出す（Face ID / Touch ID 等）
	const registrationResponse = await startRegistration({
		optionsJSON: options,
	});

	// サーバーに登録レスポンスを送信して検証
	await request("/authentication/passkey/register/finish", {
		method: "POST",
		headers: getClientOriginHeader(),
		body: JSON.stringify({ response: registrationResponse, name: deviceName }),
	});
};

/**
 * パスキーの登録を行う（2 ステップ）
 * @param deviceName デバイスの識別名
 */
export const registerPasskey = async (deviceName: string): Promise<void> => {
	assertPasskeyAvailable();

	// サーバーからチャレンジ（WebAuthn Options）を取得
	const options = await request<PublicKeyCredentialCreationOptionsJSON>(
		"/authentication/passkey/register/begin",
		{ headers: getClientOriginHeader() },
	);

	// ブラウザの WebAuthn API を呼び出す（Face ID / Touch ID 等）
	const registrationResponse = await startRegistration({
		optionsJSON: options,
	});

	// サーバーに登録レスポンスを送信して検証
	await request("/authentication/passkey/register/finish", {
		method: "POST",
		headers: getClientOriginHeader(),
		body: JSON.stringify({ response: registrationResponse, name: deviceName }),
	});
};

/**
 * パスキーで認証してセッショントークンを取得する（2 ステップ）
 * @returns セッショントークン（JWT）
 */
export const authenticateWithPasskey =
	async (): Promise<SessionTokenResponse> => {
		assertPasskeyAvailable();

		// サーバーからチャレンジ（WebAuthn Options）を取得
		const options = await request<PublicKeyCredentialRequestOptionsJSON>(
			"/authentication/passkey/verify/begin",
			{ headers: getClientOriginHeader() },
		);

		// ブラウザの WebAuthn API を呼び出す（Face ID / Touch ID 等）
		const authResponse = await startAuthentication({ optionsJSON: options });

		// サーバーに認証レスポンスを送信して検証・トークン取得
		return request<SessionTokenResponse>(
			"/authentication/passkey/verify/finish",
			{
				method: "POST",
				headers: getClientOriginHeader(),
				body: JSON.stringify({ response: authResponse }),
			},
		);
	};

/**
 * 登録済みパスキーの一覧を取得する
 */
export const fetchPasskeys = () =>
	request<PasskeyItem[]>("/authentication/passkey");

/**
 * 指定のパスキーを削除する
 */
export const deletePasskey = (id: number): Promise<void> =>
	request<void>(`/authentication/passkey/${id}`, { method: "DELETE" });
