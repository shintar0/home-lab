import { computed, ref } from "vue";

const SESSION_KEY = "homelab:auth_session";
const isAuthBypassEnabled = import.meta.env.VITE_AUTH_BYPASS === "true";

/** JWT ペイロードの型（署名は検証しない・期限チェックのみ） */
type JwtPayload = {
	exp: number; // Unix 秒
};

/** JWT のペイロード部分を base64url デコードする */
const decodeJwtPayload = (token: string): JwtPayload | null => {
	try {
		const parts = token.split(".");
		if (parts.length !== 3) return null;
		const payload = parts[1];
		// base64url → base64 に変換してデコード
		const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
		return JSON.parse(atob(base64)) as JwtPayload;
	} catch {
		return null;
	}
};

/** セッションが有効かどうかを判定する */
const isTokenValid = (token: string): boolean => {
	const payload = decodeJwtPayload(token);
	if (!payload) return false;
	// exp は Unix 秒なので 1000 倍してミリ秒に変換
	return Date.now() < payload.exp * 1000;
};

// セッショントークンのリアクティブな状態
const _sessionToken = ref<string | null>(sessionStorage.getItem(SESSION_KEY));

/**
 * サイト全体認証のコンポーザブル
 *
 * セッションは sessionStorage に保存し、タブを閉じると消える。
 * JWT の exp フィールドで 30 分の有効期限を管理する。
 */
export const useAuthentication = () => {
	/** 現在のセッションが有効かどうか */
	const isAuthenticated = computed(() => {
		// 自宅サーバ（LAN 内専用）向け: VITE_AUTH_BYPASS=true でビルドした場合は常に認証済みとする
		if (isAuthBypassEnabled) {
			return true;
		}

		const token = _sessionToken.value;
		if (!token) return false;
		return isTokenValid(token);
	});

	/**
	 * 認証成功後にセッショントークンを保存する
	 * @param token サーバーから受け取った JWT
	 */
	const saveSession = (token: string): void => {
		sessionStorage.setItem(SESSION_KEY, token);
		_sessionToken.value = token;
	};

	/**
	 * セッションをクリアして認証状態をリセットする
	 */
	const clearSession = (): void => {
		sessionStorage.removeItem(SESSION_KEY);
		_sessionToken.value = null;
	};

	/**
	 * sessionStorage の最新値でリアクティブ状態を同期する
	 * （ページリロード後など）
	 */
	const syncSession = (): void => {
		_sessionToken.value = sessionStorage.getItem(SESSION_KEY);
	};

	/**
	 * CUD API リクエスト用に現在のセッショントークンを取得する
	 * 有効期限切れの場合は null を返す
	 */
	const getToken = (): string | null => {
		const token = _sessionToken.value;
		if (!token || !isTokenValid(token)) return null;
		return token;
	};

	return {
		isAuthenticated,
		saveSession,
		clearSession,
		syncSession,
		getToken,
	};
};
