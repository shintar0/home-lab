import { CronJob } from "cron";
import { sendMinutelyNotification } from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";

export function registerMinutelyCron() {
	// 15分ごとに実行
	CronJob.from({
		cronTime: "*/15 * * * *",
		onTick: async () => {
			logger.info("Running minutely cron job");
			try {
				const result = await Promise.all([sendMinutelyNotification()]);
				logger.info("Minutely notification job result:", result);
			} catch (err) {
				// DB接続エラーやその他のエラーを詳細ログ出力
				logger.error("Error in minutely cron job:", {
					error: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
			}
		},
		start: true,
	});

	logger.info("Cron job scheduled: Every 15 minutes");
}
