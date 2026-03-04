/**
 * 日付をJST (Asia/Tokyo) 基準の YYYY-MM-DD 形式文字列に変換する。
 *
 * Note: `new Date().toISOString()` は常にUTCを返すため、JST では
 * 深夜0時〜午前9時の間に日付がずれる。本関数はそれを防ぐために
 * Intl.DateTimeFormat を使って明示的にJSTで整形する。
 *
 * @param date 変換する日付（省略時は現在時刻）
 * @returns YYYY-MM-DD 形式の文字列（JST基準）
 */
export const toJSTDateString = (date: Date = new Date()): string => {
	// sv-SE ロケールは ISO 8601 形式 (YYYY-MM-DD) を返すため、加工不要
	return new Intl.DateTimeFormat("sv-SE", {
		timeZone: "Asia/Tokyo",
	}).format(date);
};
