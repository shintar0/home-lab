import { InternalServerError } from "../../errors/InternalServerError.js";
import logger from "../../logger.js";
import {
	formatBillingSlackMessage,
	generateBillingReport,
} from "../../services/billing/cloud-billing.service.js";

/**
 * 請求情報チェックジョブの実行結果
 */
export interface BillingCheckResult {
	job: string;
	executed: boolean;
	message: string;
}

/**
 * Slack へメッセージを送信する内部ヘルパー
 */
const postToSlack = async (text: string): Promise<void> => {
	const webhookUrl = process.env.SLACK_WEBHOOK_URL;
	if (!webhookUrl) {
		throw new InternalServerError("SLACK_WEBHOOK_URL が設定されていません");
	}
	const response = await fetch(webhookUrl, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ text }),
	});
	if (!response.ok) {
		throw new InternalServerError(
			`Slack 通知の送信に失敗しました: ${response.status}`,
		);
	}
};

/**
 * クラウド請求情報チェックジョブを実行する
 */
export const executeBillingCheckJob = async (): Promise<BillingCheckResult> => {
	logger.info("クラウド請求情報チェックジョブを開始します");

	try {
		const report = await generateBillingReport();
		const slackMessage = formatBillingSlackMessage(report);

		await postToSlack(slackMessage);

		logger.info("クラウド請求情報チェックジョブが完了しました", {
			totalCost: report.totalCost,
		});

		return {
			job: "billingCheck",
			executed: true,
			message: `請求情報チェック完了: $${report.totalCost.toFixed(2)}`,
		};
	} catch (err) {
		logger.error("クラウド請求情報チェックジョブエラー:", err);

		// Slack 通知があった場合は失敗を通知
		try {
			await postToSlack(
				`❌ クラウド請求情報チェックに失敗しました\n${String(err)}`,
			);
		} catch (slackErr) {
			logger.error("Slack 通知の送信に失敗しました:", slackErr);
		}

		return {
			job: "billingCheck",
			executed: false,
			message: `請求情報チェック失敗: ${String(err)}`,
		};
	}
};
