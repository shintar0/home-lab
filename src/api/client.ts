/**
 * APIリクエストのオプション型定義
 * RequestInitを拡張し、クエリパラメータを指定可能にする
 */
type RequestOptions = RequestInit & {
	params?: Record<string, string | number | undefined>;
};

const BASE_URL = "/api";
const SESSION_KEY = "homelab:auth_session";

/**
 * セッショントークンを sessionStorage から取得する
 * CUD リクエストの Bearer 認証で使用する
 */
const getSessionToken = (): string | null =>
	sessionStorage.getItem(SESSION_KEY);

/**
 * 汎用APIリクエスト関数
 *
 * GET/HEAD/OPTIONS 以外のリクエストには自動で Authorization: Bearer ヘッダーを付与する。
 *
 * @template T レスポンスの型
 * @param path APIのエンドポイント（例: "/users"）
 * @param options リクエストオプション（クエリパラメータやヘッダーなど）
 * @returns レスポンスデータ（JSONパース済み）
 * @throws APIリクエストが失敗した場合にエラーをスロー
 */
export async function request<T>(
	path: string,
	options: RequestOptions = {},
): Promise<T> {
	const { params, ...init } = options;

	// pathが "/users" の場合、BASE_URL + path は "/api/users" となることを期待
	const normalizedPath = path.startsWith("/") ? path : `/${path}`;
	const url = new URL(BASE_URL + normalizedPath, window.location.origin);

	if (params) {
		Object.entries(params).forEach(([key, value]) => {
			if (value !== undefined) {
				url.searchParams.append(key, String(value));
			}
		});
	}

	// CUD 操作にはセッショントークンを Bearer として付与する
	const method = (init.method ?? "GET").toUpperCase();
	const authHeaders: Record<string, string> = {};
	if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
		const token = getSessionToken();
		if (token) {
			authHeaders.Authorization = `Bearer ${token}`;
		}
	}

	// ...init を先にスプレッドし、headers を後に上書きすることで
	// authHeaders（Authorizationヘッダー）が init.headers に消されないようにする
	const response = await fetch(url.toString(), {
		...init,
		headers: {
			"Content-Type": "application/json",
			...authHeaders,
			...init.headers,
		},
	});

	if (!response.ok) {
		const errorBody = await response.text();
		// レスポンスのJSONの error フィールドがあればそちらを優先する
		let message: string;
		try {
			const json = JSON.parse(errorBody);
			message = json.error ?? errorBody;
		} catch {
			message = errorBody;
		}
		// グローバルエラーダイアログに通知
		window.dispatchEvent(
			new CustomEvent("api-error", {
				detail: { status: response.status, message },
			}),
		);
		throw new Error(
			`API Error: ${response.status} ${response.statusText} - ${errorBody}`,
		);
	}

	// 204 No Content の場合は空オブジェクトを返す
	if (response.status === 204) {
		return {} as T;
	}

	return response.json();
}
