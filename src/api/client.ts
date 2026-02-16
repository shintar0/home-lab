/**
 * APIリクエストのオプション型定義
 * RequestInitを拡張し、クエリパラメータを指定可能にする
 */
type RequestOptions = RequestInit & {
	params?: Record<string, string | number | undefined>;
};

const BASE_URL = "/api";

/**
 * 汎用APIリクエスト関数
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

	// パスがスラッシュで始まる場合は除去して結合するか、単純に連結する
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

	const response = await fetch(url.toString(), {
		headers: {
			"Content-Type": "application/json",
			...init.headers,
		},
		...init,
	});

	if (!response.ok) {
		// エラーハンドリングは適宜拡張する
		const errorBody = await response.text();
		throw new Error(
			`API Error: ${response.status} ${response.statusText} - ${errorBody}`,
		);
	}

	// 204 No Contentの場合はnullを返すなど調整可能だが、今回はjsonを基本とする
	if (response.status === 204) {
		return {} as T;
	}

	return response.json();
}
