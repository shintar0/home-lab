import cron from "node-cron";
import {
	runDaily0900Jobs,
	runDaily1200Jobs,
} from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";

export function registerDailyCron() {
	// 毎日 JST 9:00（UTC 0:00）に実行
	cron.schedule(
		"0 9 * * *",
		async () => {
			logger.info("Running daily 09:00 cron job");
			try {
				await runDaily0900Jobs();
			} catch (err) {
				logger.error("Error in daily 09:00 cron job:", err);
			}
		},
		{ timezone: "Asia/Tokyo" },
	);

	// 毎日 JST 12:00（UTC 3:00）に実行
	cron.schedule(
		"0 12 * * *",
		async () => {
			logger.info("Running daily 12:00 cron job");
			try {
				await runDaily1200Jobs();
			} catch (err) {
				logger.error("Error in daily 12:00 cron job:", err);
			}
		},
		{ timezone: "Asia/Tokyo" },
	);

	logger.info("Cron jobs scheduled: Daily 09:00 and 12:00 JST");
}
