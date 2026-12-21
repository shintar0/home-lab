/** 通知パターン（cronスケジュールと表示用の説明文字列） */
export const NOTIFICATION_PATTERNS = {
	DAILY_0900: { cron: "0 9 * * *", description: "毎日 9:00" },
	DAILY_1800: { cron: "0 18 * * *", description: "毎日 18:00" },
} as const;

/** 日次通知cronジョブのスケジュール定義 */
export const DAILY_CRON_JOBS = [
	NOTIFICATION_PATTERNS.DAILY_0900,
	NOTIFICATION_PATTERNS.DAILY_1800,
] as const;
