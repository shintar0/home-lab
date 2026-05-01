import { InternalServerError } from "../../errors/InternalServerError.js";
import {
	type BillingData,
	fetchAllBillingData,
} from "../../lib/cloud-billing.js";
import logger from "../../logger.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import { getSettingByKey } from "../common/settings.service.js";

/**
 * クラウド請求情報のレポート
 */
export interface BillingReport {
	date: Date;
	text: string;
	totalCost: number;
}

/**
 * 請求情報をテキスト形式でフォーマットする
 */
function formatBillingText(billing: BillingData): string {
	const dateStr = billing.date.toISOString().slice(0, 10);
	let text = `${dateStr} 時点の利用料金\n`;

	// Fly.io の情報
	if (billing.flyIo) {
		text += `- Fly.io $${billing.flyIo.totalCost.toFixed(2)}\n`;
		for (const machine of billing.flyIo.machines) {
			text += `  - \`${machine.name}\`: $${machine.cost.toFixed(2)}\n`;
		}
	}

	// Cloudflare の情報
	if (billing.cloudflare) {
		text += `- Cloudflare $${billing.cloudflare.totalCost.toFixed(2)}\n`;
		for (const bucket of billing.cloudflare.buckets) {
			if (
				bucket.storageGB > 0 ||
				bucket.readRequests > 0 ||
				bucket.writeRequests > 0
			) {
				text += `  - バケット\`${bucket.name}\`: `;
				const parts = [];
				if (bucket.storageGB > 0)
					parts.push(`${bucket.storageGB.toFixed(2)} GB`);
				if (bucket.readRequests > 0)
					parts.push(`${bucket.readRequests} read ops`);
				if (bucket.writeRequests > 0)
					parts.push(`${bucket.writeRequests} write ops`);
				text += `${parts.join(", ")}\n`;
			}
		}
		if (billing.cloudflare.totalStorageGB > 0) {
			text += `  - ストレージ合計: ${billing.cloudflare.totalStorageGB.toFixed(2)} GB\n`;
		}
		if (billing.cloudflare.totalReadRequests > 0) {
			text += `  - 読み取り合計: ${billing.cloudflare.totalReadRequests} リクエスト\n`;
		}
		if (billing.cloudflare.totalWriteRequests > 0) {
			text += `  - 書き込み合計: ${billing.cloudflare.totalWriteRequests} リクエスト\n`;
		}
	}

	// Supabase の情報
	if (billing.supabase) {
		text += `- Supabase: $${billing.supabase.totalCost.toFixed(2)}\n`;
		if (billing.supabase.database.usageBytes > 0) {
			const dbGB = (billing.supabase.database.usageBytes / 1024 ** 3).toFixed(
				2,
			);
			text += `  - Database: ${dbGB} GB\n`;
		}
		if (billing.supabase.storage.usageBytes > 0) {
			const storageGB = (
				billing.supabase.storage.usageBytes /
				1024 ** 3
			).toFixed(2);
			text += `  - Storage: ${storageGB} GB\n`;
		}
	}

	return text.trim();
}

/**
 * クラウド請求情報レポートを生成する
 */
export async function generateBillingReport(): Promise<BillingReport> {
	logger.info("クラウド請求情報レポート生成を開始します");

	try {
		const billing = await fetchAllBillingData();
		const text = formatBillingText(billing);

		logger.info("クラウド請求情報レポート生成完了", {
			totalCost: billing.totalCost,
		});

		return {
			date: billing.date,
			text,
			totalCost: billing.totalCost,
		};
	} catch (error) {
		logger.error("クラウド請求情報レポート生成エラー:", error);
		throw error;
	}
}

/**
 * Slack 通知用のメッセージを生成する
 */
export function formatBillingSlackMessage(report: BillingReport): string {
	return `💰 クラウド請求情報\n\n${report.text}\n\n合計: $${report.totalCost.toFixed(2)}`;
}

/** 請求情報チェックジョブの実行結果 */
export interface BillingCheckResult {
	job: string;
	executed: boolean;
	message: string;
}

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
export const executeBillingCheckJob = async (
	settingsRepo: SettingsRepository,
): Promise<BillingCheckResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.cloudBilling.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "billingCheck",
			executed: false,
			message: "通知が無効になっています",
		};
	}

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
