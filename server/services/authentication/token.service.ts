import { jwtVerify, SignJWT } from "jose";

/** 認証セッションの有効期間（ミリ秒） */
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 時間

/** JWT の署名シークレットを取得 */
const getSecret = (): Uint8Array => {
	const secret = process.env.AUTH_SECRET;
	if (!secret) {
		// 本番環境では必ず設定すること
		if (process.env.NODE_ENV === "production") {
			throw new Error("環境変数 AUTH_SECRET が設定されていません");
		}
		// 開発環境はデフォルト値で動作させる
		return new TextEncoder().encode("dev-secret-change-in-production");
	}
	return new TextEncoder().encode(secret);
};

/**
 * 認証成功後にセッショントークン（JWT）を発行する
 * 有効期間は 8 時間
 */
export const issueSessionToken = async (): Promise<string> => {
	const secret = getSecret();
	const expiresAt = Date.now() + SESSION_DURATION_MS;

	const token = await new SignJWT({ exp: Math.floor(expiresAt / 1000) })
		.setProtectedHeader({ alg: "HS256" })
		.setIssuedAt()
		.setExpirationTime(Math.floor(expiresAt / 1000))
		.sign(secret);

	return token;
};

/**
 * セッショントークンを検証する
 * @returns true なら有効、false なら無効・期限切れ
 */
export const verifySessionToken = async (token: string): Promise<boolean> => {
	try {
		const secret = getSecret();
		await jwtVerify(token, secret);
		return true;
	} catch {
		return false;
	}
};
