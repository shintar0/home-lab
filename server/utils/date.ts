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
 * 今日が（年齢で）誕生日か取得する関数
 * @param birthDate 生年月日
 * @param today 年齢を計算する基準日（省略時は現在日付）
 * @returns 今日が年齢での誕生日ならtrue、そうでなければfalse
 */
export const isBirthday = (
	birthDate: Date,
	today: Date = new Date(),
): boolean => {
	return (
		birthDate.getDate() === today.getDate() &&
		birthDate.getMonth() === today.getMonth()
	);
};

/**
 * 年齢を取得する関数
 * @param birthDate 生年月日
 * @param today 年齢を計算する基準日（省略時は現在日付）
 * @returns 年齢（整数、誕生日が来ていない場合は1歳若くなる）
 */
export const getAge = (birthDate: Date, today: Date = new Date()): number => {
	let age = today.getFullYear() - birthDate.getFullYear();
	const hasHadBirthdayThisYear =
		today.getMonth() > birthDate.getMonth() ||
		(today.getMonth() === birthDate.getMonth() &&
			today.getDate() >= birthDate.getDate());
	if (!hasHadBirthdayThisYear) {
		age--;
	}
	return age;
};

/**
 * 今日が月齢での誕生日か取得する関数
 * @param birthDate 生年月日
 * @param today 月齢を計算する基準日（省略時は現在日付）
 * @returns 今日が月齢での誕生日ならtrue、そうでなければfalse
 */
export const isMonthlyAnniversary = (
	birthDate: Date,
	today: Date = new Date(),
): boolean => {
	// 同じ日であれば月齢の誕生日とみなす（例: 1月15日生まれなら毎月15日が月齢の誕生日）
	return birthDate.getDate() === today.getDate();
};

/**
 * 月齢を取得する関数
 * @param birthDate 生年月日
 * @param today 月齢を計算する基準日（省略時は現在日付）
 * @returns 月齢（整数、当月内でまだ誕生日の日を迎えていない場合は1を引いて、完全に経過した月数を返す）
 */
export const getMonthlyAge = (
	birthDate: Date,
	today: Date = new Date(),
): number => {
	let months = (today.getFullYear() - birthDate.getFullYear()) * 12;
	months += today.getMonth() - birthDate.getMonth();

	// 今月の誕生日を迎えていない場合は1を引く
	if (today.getDate() < birthDate.getDate()) {
		months--;
	}
	return months;
};
