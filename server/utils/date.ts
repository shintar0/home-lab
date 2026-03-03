/**
 * 今日が第二月曜日かどうかを判定するユーティリティ関数
 */
export const isSecondMonday = (date: Date): boolean => {
	const dayOfWeek = date.getDay();
	const dayOfMonth = date.getDate();

	// 月曜日であることを確認
	if (dayOfWeek !== 1) {
		return false;
	}

	// 1日から7日が第一週、8日から14日が第二週
	return dayOfMonth >= 8 && dayOfMonth <= 14;
};
