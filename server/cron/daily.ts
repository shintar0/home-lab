import { CronJob } from "cron";
import {
	runDaily0900Jobs,
	runDaily1200Jobs,
	runDaily1800Jobs,
} from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";

// タイマーノリプによる missed execution を許容する閘度（ms）
// fly.io 等からの起動遅延やタイマードリフトを考慮に 5 分の許容幅を設定する
const THRESHOLD_MS = 5 * 60 * 1000;

export function registerDailyCron() {
	// 毎日 JST 9:00 に実行
	CronJob.from({
		cronTime: "0 9 * * *",
		onTick: async () => {
			logger.info("Running daily 09:00 cron job");
			try {
				await runDaily0900Jobs();
			} catch (err) {
				logger.error("Error in daily 09:00 cron job:", err);
			}
		},
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	// 毎日 JST 12:00 に実行
	CronJob.from({
		cronTime: "0 12 * * *",
		onTick: async () => {
			logger.info("Running daily 12:00 cron job");
			try {
				await runDaily1200Jobs();
			} catch (err) {
				logger.error("Error in daily 12:00 cron job:", err);
			}
		},
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	// 毎日 JST 18:00 に実行
	CronJob.from({
		cronTime: "0 18 * * *",
		onTick: async () => {
			logger.info("Running daily 18:00 cron job");
			try {
				await runDaily1800Jobs();
			} catch (err) {
				logger.error("Error in daily 18:00 cron job:", err);
			}
		},
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	logger.info("Cron jobs scheduled: Daily 09:00, 12:00 and 18:00 JST");
}
