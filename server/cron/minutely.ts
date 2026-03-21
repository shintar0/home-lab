import { CronJob } from "cron";
import { sendMinutelyNotification } from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";

export function registerMinutelyCron() {
	// 5分ごとに実行
	CronJob.from({
		cronTime: "*/5 * * * *",
		onTick: async () => {
			logger.info("Running minutely cron job");
			try {
				const result = await Promise.all([sendMinutelyNotification()]);
				logger.info("Minutely notification job result:", result);
			} catch (err) {
				logger.error("Error in cron job:", err);
			}
		},
		start: true,
	});

	logger.info("Cron job scheduled: Every 5 minutes");
}
