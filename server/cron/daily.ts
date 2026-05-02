import { CronJob } from "cron";
import { DAILY_CRON_JOBS, NOTIFICATION_PATTERNS } from "../../types/notify.js";
import {
	runDaily0900Jobs,
	runDaily1200Jobs,
	runDaily1800Jobs,
	runDaily2100Jobs,
} from "../controllers/notify/notify.controller.js";
import logger from "../logger.js";
import { runMoneyBackup } from "../services/backup/money.backup.service.js";

// タイマードリフトや起動遅延を考慮した 5 分の許容幅
const THRESHOLD_MS = 5 * 60 * 1000;

// バックアップジョブのcron式。
// CRON_TYPE（notification / backup）や CRON_PATTERN を導入して通知ジョブと統一することも検討したが、
// バックアップジョブは「常時実行・結果によるアイコン切り替え・Slack直接呼び出し」と通知ジョブとは
// 性質が異なるため、無理に共通化するとフレームワーク側が複雑になると判断し定数のみに留めた。
const BACKUP_CRON = "0 0 * * *";

// cronパターンと実行関数のマッピング
const DAILY_JOB_RUNNERS: Record<string, () => Promise<unknown>> = {
	[NOTIFICATION_PATTERNS.DAILY_0900.cron]: runDaily0900Jobs,
	[NOTIFICATION_PATTERNS.DAILY_1200.cron]: runDaily1200Jobs,
	[NOTIFICATION_PATTERNS.DAILY_1800.cron]: runDaily1800Jobs,
	[NOTIFICATION_PATTERNS.DAILY_2100.cron]: runDaily2100Jobs,
};

export function registerDailyCron() {
	// 毎日 JST 0:00 にバックアップ処理を実行（通知ジョブではないため個別登録）
	CronJob.from({
		cronTime: BACKUP_CRON,
		onTick: async () => {
			logger.info("Running daily 00:00 backup cron job");
			try {
				const result = await runMoneyBackup();
				logger.info(`[backup:money] 完了: ${result.message}`);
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
				const webhookUrl = process.env.SLACK_WEBHOOK_URL;
				if (webhookUrl) {
					await fetch(webhookUrl, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							text: `❌ [バックアップ:money] バックアップに失敗しました: ${String(err)}`,
						}),
					}).catch(() => {
						logger.error("Slack 通知の送信に失敗しました");
					});
				}
			} finally {
				// cron 実行後に明示的にGCを呼び、256MB制限環境でのメモリ逼迫を防ぐ
				Bun.gc(false);
			}
		},
		start: true,
		timeZone: "Asia/Tokyo",
		threshold: THRESHOLD_MS,
	});

	for (const pattern of DAILY_CRON_JOBS) {
		CronJob.from({
			cronTime: pattern.cron,
			onTick: async () => {
				logger.info(`Running daily ${pattern.description} cron job`);
				const runner = DAILY_JOB_RUNNERS[pattern.cron];
				if (!runner) {
					logger.error(
						`No runner found for daily cron pattern: ${pattern.cron}`,
					);
					return;
				}
				try {
					await runner();
				} catch (err) {
					logger.error(`Error in daily ${pattern.description} cron job:`, {
						error: err instanceof Error ? err.message : String(err),
						stack: err instanceof Error ? err.stack : undefined,
					});
				} finally {
					// cron 実行後に明示的にGCを呼び、256MB制限環境でのメモリ逼迫を防ぐ
					Bun.gc(false);
				}
			},
			start: true,
			timeZone: "Asia/Tokyo",
			threshold: THRESHOLD_MS,
		});
	}

	const schedules = DAILY_CRON_JOBS.map((p) => p.description).join(", ");
	logger.info(`Cron jobs scheduled: Daily 00:00, ${schedules} JST`);
}
