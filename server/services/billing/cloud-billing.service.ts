import {
	type BillingData,
	fetchAllBillingData,
} from "../../lib/cloud-billing.js";
import logger from "../../logger.js";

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
