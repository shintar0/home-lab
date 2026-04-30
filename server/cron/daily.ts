import { CronJob } from "cron";
import { executeBillingCheckJob } from "../controllers/billing/billing.controller.js";
import {
	runDaily0900Jobs,
	runDaily1200Jobs,
	runDaily1800Jobs,
} from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";
import { runMoneyBackup } from "../services/backup/money.backup.service.js";

// タイマーノリプによる missed execution を許容する閘度（ms）
// fly.io 等からの起動遅延やタイマードリフトを考慮に 5 分の許容幅を設定する
const THRESHOLD_MS = 5 * 60 * 1000;

export function registerDailyCron() {
	// 毎日 JST 0:00 にバックアップ処理を実行
	CronJob.from({
		cronTime: "0 0 * * *",
		onTick: async () => {
			logger.info("Running daily 00:00 backup cron job");
			try {
				const result = await runMoneyBackup();
				logger.info(`[backup:money] 完了: ${result.message}`);
				// スキップ・成功いずれも Slack へ通知
				const webhookUrl = process.env.SLACK_WEBHOOK_URL;
				if (webhookUrl) {
					const icon = result.status === "success" ? "✅" : "⏭️";
					await fetch(webhookUrl, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							text: `${icon} [バックアップ:money] ${result.message}`,
						}),
					});
				}
			} catch (err) {
				logger.error("Error in daily 00:00 backup cron job:", {
					error: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
				// 失敗時も Slack へ通知
				const webhookUrl = process.env.SLACK_WEBHOOK_URL;
				if (webhookUrl) {
					await fetch(webhookUrl, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							text: `❌ [バックアップ:money] バックアップに失敗しました: ${String(err)}`,
						}),
					}).catch(() => {
						// Slack 通知自体の失敗はログのみ
						logger.error("Slack 通知の送信に失敗しました");
					});
				}
			}
		},
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	// 毎日 JST 9:00 に実行
	CronJob.from({
		cronTime: "0 9 * * *",
		onTick: async () => {
			logger.info("Running daily 09:00 cron job");
			try {
				await runDaily0900Jobs();
			} catch (err) {
				logger.error("Error in daily 09:00 cron job:", {
					error: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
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
				logger.error("Error in daily 12:00 cron job:", {
					error: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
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
				logger.error("Error in daily 18:00 cron job:", {
					error: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
			}
		},
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	// 毎日 JST 21:00 にクラウド請求情報チェックを実行
	CronJob.from({
		cronTime: "0 21 * * *",
		onTick: async () => {
			logger.info("Running daily 21:00 billing check cron job");
			try {
				const result = await executeBillingCheckJob();
				logger.info("Daily 21:00 billing check job result:", result);
			} catch (err) {
				logger.error("Error in daily 21:00 billing check cron job:", {
					error: err instanceof Error ? err.message : String(err),
					stack: err instanceof Error ? err.stack : undefined,
				});
			}
		},
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	logger.info(
		"Cron jobs scheduled: Daily 00:00, 09:00, 12:00, 18:00 and 21:00 JST",
	);
}
