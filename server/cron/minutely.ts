import cron from "node-cron";
import { sendMinutelyNotification } from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";

export function registerMinutelyCron() {
	cron.schedule("* * * * *", async () => {
		logger.info("Running minutely cron job");
		try {
			const result = await Promise.all([sendMinutelyNotification()]);
			logger.info("Minutely notification job result:", result);
		} catch (err) {
			logger.error("Error in cron job:", err);
		}
	});

	logger.info("Cron job scheduled: Every minute");
}
