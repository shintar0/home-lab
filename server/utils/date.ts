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

/**
 * 特定の日にちからの経過日数を取得するユーティリティ関数
 */
export const getElapsedDays = (
	fromDate: Date,
	toDate: Date = new Date(),
): number => {
	const from = new Date(
		fromDate.getFullYear(),
		fromDate.getMonth(),
		fromDate.getDate(),
	);
	const to = new Date(
		toDate.getFullYear(),
		toDate.getMonth(),
		toDate.getDate(),
	);
	const diffTime = to.getTime() - from.getTime();
	return Math.floor(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * 特定の日にちからの経過月数を取得するユーティリティ関数
 */
export const getElapsedMonths = (
	fromDate: Date,
	toDate: Date = new Date(),
): number => {
	const fromYear = fromDate.getFullYear();
	const fromMonth = fromDate.getMonth();
	const toYear = toDate.getFullYear();
	const toMonth = toDate.getMonth();
	return (toYear - fromYear) * 12 + (toMonth - fromMonth);
};
