import { CronJob } from "cron";
import {
	MINUTELY_CRON_JOBS,
	NOTIFICATION_PATTERNS,
} from "../../types/notify.js";
import { sendMinutelyNotification } from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";

// cronパターンと実行関数のマッピング
const MINUTELY_JOB_RUNNERS: Record<string, () => Promise<unknown>> = {
	[NOTIFICATION_PATTERNS.MINUTELY_15.cron]: sendMinutelyNotification,
};

export function registerMinutelyCron() {
	for (const pattern of MINUTELY_CRON_JOBS) {
		CronJob.from({
			cronTime: pattern.cron,
			onTick: async () => {
				logger.info(`Running ${pattern.description} cron job`);
				const runner = MINUTELY_JOB_RUNNERS[pattern.cron];
				if (!runner) {
					logger.error(
						`No runner found for minutely cron pattern: ${pattern.cron}`,
					);
					return;
				}
				try {
					await runner();
				} catch (err) {
					logger.error(`Error in ${pattern.description} cron job:`, {
						error: err instanceof Error ? err.message : String(err),
						stack: err instanceof Error ? err.stack : undefined,
					});
				} finally {
					// cron 実行後に明示的にGCを呼び、256MB制限環境でのメモリ逼迫を防ぐ
					Bun.gc(false);
				}
			},
			start: true,
		});
	}

	const schedules = MINUTELY_CRON_JOBS.map((p) => p.description).join(", ");
	logger.info(`Cron job scheduled: ${schedules}`);
}
