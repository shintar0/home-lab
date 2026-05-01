/** 通知パターン（cronスケジュールと表示用の説明文字列） */
export const NOTIFICATION_PATTERNS = {
	DAILY_0900: { cron: "0 9 * * *", description: "毎日 9:00" },
	// cron は毎週月曜 9:00 だが、実際の通知送信は executeMoneyJob 内で isSecondMonday() により制御される。
	// このパターンの cron は DAILY_CRON_JOBS には含めず、Settings 画面の説明表示のみに使用する。
	SECOND_MONDAY_0900: { cron: "0 9 * * 1", description: "毎月第二月曜日 9:00" },
	DAILY_1200: { cron: "0 12 * * *", description: "毎日 12:00" },
	DAILY_1800: { cron: "0 18 * * *", description: "毎日 18:00" },
	DAILY_2100: { cron: "0 21 * * *", description: "毎日 21:00" },
	MINUTELY_15: { cron: "*/15 * * * *", description: "15分ごと" },
} as const;

/** 通知設定定義 */
export const NOTIFICATION_DEFINITIONS = [
	{
		key: "notify.anniversary.enabled" as const,
		label: "記念日通知",
		pattern: NOTIFICATION_PATTERNS.DAILY_0900,
	},
	{
		key: "notify.money.enabled" as const,
		label: "収支入力リマインダー",
		pattern: NOTIFICATION_PATTERNS.SECOND_MONDAY_0900,
	},
	{
		key: "notify.growth.enabled" as const,
		label: "成長お祝い通知",
		pattern: NOTIFICATION_PATTERNS.DAILY_0900,
	},
	{
		key: "notify.dinnerRecommendation.enabled" as const,
		label: "晩御飯おすすめ通知",
		pattern: NOTIFICATION_PATTERNS.DAILY_1200,
	},
	{
		key: "notify.pollenForecast.enabled" as const,
		label: "花粉予報通知",
		pattern: NOTIFICATION_PATTERNS.DAILY_1800,
	},
	{
		key: "notify.investmentTrust.enabled" as const,
		label: "投資信託下落通知",
		pattern: NOTIFICATION_PATTERNS.DAILY_0900,
	},
	{
		key: "notify.cloudBilling.enabled" as const,
		label: "クラウド請求通知",
		pattern: NOTIFICATION_PATTERNS.DAILY_2100,
	},
	{
		key: "notify.gmail.enabled" as const,
		label: "Gmail新着通知",
		pattern: NOTIFICATION_PATTERNS.MINUTELY_15,
	},
] as const;

/** 通知設定キーの型 */
export type NotificationKey = (typeof NOTIFICATION_DEFINITIONS)[number]["key"];

/** 日次通知cronジョブのスケジュール定義 */
export const DAILY_CRON_JOBS = [
	NOTIFICATION_PATTERNS.DAILY_0900,
	NOTIFICATION_PATTERNS.DAILY_1200,
	NOTIFICATION_PATTERNS.DAILY_1800,
	NOTIFICATION_PATTERNS.DAILY_2100,
] as const;

/** 分次通知cronジョブのスケジュール定義 */
export const MINUTELY_CRON_JOBS = [NOTIFICATION_PATTERNS.MINUTELY_15] as const;
