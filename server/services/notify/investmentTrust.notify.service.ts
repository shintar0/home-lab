import { InternalServerError } from "../../errors/InternalServerError.js";
import { fetchFundPrice } from "../../lib/minkabu.js";
import logger from "../../logger.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import type { InvestmentTrustRepository } from "../../repositories/investment/investmentTrust.repository.js";
import { getSettingByKey } from "../common/settings.service.js";
import type { NotifyJobResult } from "./notify.service.js";

/** 買い増しチャンスと判断する前日比の閾値（%）。この値以下で通知する */
const DROP_THRESHOLD_PERCENT = -5.0;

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
			`Slack通知の送信に失敗しました: ${response.status}`,
		);
	}
};

/**
 * 投資信託下落通知ジョブ
 * 監視対象ファンドの前日比が DROP_THRESHOLD_PERCENT 以下であれば買い増しチャンスとして通知する
 */
export const executeInvestmentTrustJob = async (
	settingsRepo: SettingsRepository,
	investmentTrustRepo: InvestmentTrustRepository,
): Promise<NotifyJobResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.investmentTrust.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "investmentTrust",
			executed: false,
			message: "通知が無効になっています",
		};
	}

	const funds = await investmentTrustRepo.findAll();
	if (funds.length === 0) {
		return {
			job: "investmentTrust",
			executed: false,
			message: "監視対象の投資信託がありません",
		};
	}

	// 各ファンドの価格を並列取得（失敗しても他のファンドの処理を続ける）
	const droppedFunds: {
		name: string;
		code: string;
		changePercent: number;
		price: number;
	}[] = [];
	const results = await Promise.allSettled(
		funds.map(async (fund) => {
			const fundPrice = await fetchFundPrice(fund.code);
			return { fund, fundPrice };
		}),
	);
	for (let i = 0; i < results.length; i++) {
		const result = results[i];
		if (result.status === "rejected") {
			logger.error(
				`投資信託の価格取得に失敗しました: ${funds[i].code}`,
				result.reason,
			);
		} else {
			const { fund, fundPrice } = result.value;
			if (fundPrice.changePercent <= DROP_THRESHOLD_PERCENT) {
				droppedFunds.push({
					name: fund.name,
					code: fund.code,
					changePercent: fundPrice.changePercent,
					price: fundPrice.price,
				});
			}
		}
	}

	if (droppedFunds.length === 0) {
		return {
			job: "investmentTrust",
			executed: false,
			message: `下落基準（前日比 ${DROP_THRESHOLD_PERCENT}%）を超えたファンドはありません`,
		};
	}

	const lines = droppedFunds
		.map(
			(f) =>
				`📉 ${f.name}（${f.code}）: 前日比 ${f.changePercent.toFixed(2)}%（基準価格: ${f.price.toLocaleString()}円）`,
		)
		.join("\n");
	const text = `💹 買い増しチャンス！基準価格が大幅に下落しています\n\n${lines}`;
	await postToSlack(text);

	return {
		job: "investmentTrust",
		executed: true,
		message: `${droppedFunds.length}件の投資信託下落を通知しました`,
	};
};
