import { CronJob } from "cron";
import { DAILY_CRON_JOBS, NOTIFICATION_PATTERNS } from "../../types/notify.js";
import {
	runDaily0900Jobs,
	runDaily1200Jobs,
	runDaily1800Jobs,
} from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";
import { runMoneyBackup } from "../services/backup/money.backup.service.js";
import { runWithGC } from "./index.js";

// タイマードリフトや起動遅延を考慮した 5 分の許容幅
const THRESHOLD_MS = 5 * 60 * 1000;

// バックアップジョブのcron式。
// CRON_TYPE（notification / backup）や CRON_PATTERN を導入して通知ジョブと統一することも検討したが、
// バックアップジョブは「常時実行・実行結果をログに出力する」と通知ジョブとは
// 性質が異なるため、無理に共通化するとフレームワーク側が複雑になると判断し定数のみに留めた。
const BACKUP_CRON = "0 0 * * *";

// cronパターンと実行関数のマッピング
const DAILY_JOB_RUNNERS: Record<string, () => Promise<unknown>> = {
	[NOTIFICATION_PATTERNS.DAILY_0900.cron]: runDaily0900Jobs,
	[NOTIFICATION_PATTERNS.DAILY_1200.cron]: runDaily1200Jobs,
	[NOTIFICATION_PATTERNS.DAILY_1800.cron]: runDaily1800Jobs,
};

/**
 * cronジョブの開始・終了・失敗を同じ形式でログに出す。
 * Dozzle で `[cron]` を検索すると実行結果を1画面で確認できる。
 */
export async function runLoggedJob(name: string, fn: () => Promise<unknown>) {
	const startedAt = Date.now();
	logger.info(`[cron] start ${name}`);
	try {
		await runWithGC(fn);
		logger.info(`[cron] done ${name} (${Date.now() - startedAt}ms)`);
	} catch (err) {
		logger.error(`[cron] failed ${name} (${Date.now() - startedAt}ms)`, {
			error: err instanceof Error ? err.message : String(err),
			stack: err instanceof Error ? err.stack : undefined,
		});
	}
}

export function registerDailyCron() {
	// 毎日 JST 0:00 にバックアップ処理を実行（通知ジョブではないため個別登録）
	CronJob.from({
		cronTime: BACKUP_CRON,
		onTick: () =>
			runLoggedJob("backup:money", async () => {
				const result = await runMoneyBackup();
				logger.info(`[cron] backup:money result: ${result.message}`);
			}),
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	for (const pattern of DAILY_CRON_JOBS) {
		CronJob.from({
			cronTime: pattern.cron,
			onTick: () => {
				const runner = DAILY_JOB_RUNNERS[pattern.cron];
				if (!runner) {
					logger.error(
						`[cron] no runner for daily cron pattern: ${pattern.cron}`,
					);
					return Promise.resolve();
				}
				return runLoggedJob(`notification:${pattern.description}`, runner);
			},
			start: true,
			timeZone: "Asia/Tokyo",
			threshold: THRESHOLD_MS,
		});
	}

	const schedules = DAILY_CRON_JOBS.map((p) => p.description).join(", ");
	logger.info(`[cron] jobs scheduled: Daily 00:00, ${schedules} JST`);
}
