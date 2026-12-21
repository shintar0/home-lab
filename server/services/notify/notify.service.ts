import { InternalServerError } from "../../errors/InternalServerError.js";
import {
	fetchKantoPollenForecast,
	POLLEN_LEVEL_EMOJI,
} from "../../lib/pollen.js";
import logger from "../../logger.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import { isSecondMonday } from "../../utils/date.js";
import { getSettingByKey } from "../common/settings.service.js";

/**
 * 通知メッセージに記載するアプリの公開URL
 * 自宅サーバでは APP_BASE_URL で切り替える
 */
const getAppBaseUrl = (): string =>
	(process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

/** 各ジョブの実行結果を表す型 */
export type NotifyJobResult = {
	job: string;
	executed: boolean;
	message: string;
};

/**
 * Slackへメッセージを送信する内部ヘルパー
 * SLACK_WEBHOOK_URL は呼び出し時に都度参照する（テスト時の差し替え対応）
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
			`Slack通知の送信に失敗しました: ${response.status}`,
		);
	}
};

/**
 * 収支通知ジョブ
 */
export const executeMoneyJob = async (
	settingsRepo: SettingsRepository,
): Promise<NotifyJobResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.money.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "money",
			executed: false,
			message: "通知が無効になっています",
		};
	}
	const today = new Date();
	if (!isSecondMonday(today)) {
		return {
			job: "money",
			executed: false,
			message: "今日は毎月第二月曜日ではありません",
		};
	}
	const moneyUrl = process.env.MONEY_APP_URL ?? "http://192.168.11.33:3500";
	const text = `💰 今日は毎月第二月曜日です。先月分の収支を入力してください。\n<${moneyUrl}/records|家計簿を開く>`;
	await postToSlack(text);
	return {
		job: "money",
		executed: true,
		message: "先月分の収支入力を通知しました",
	};
};

/**
 * 花粉飛散予報通知ジョブ
 * tenki.jp から翌日の関東・甲信地方の花粉予報を取得して Slack へ通知する
 */
export const executePollenForecastJob = async (
	settingsRepo: SettingsRepository,
): Promise<NotifyJobResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.pollenForecast.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "pollenForecast",
			executed: false,
			message: "通知が無効になっています",
		};
	}
	try {
		const forecast = await fetchKantoPollenForecast();
		if (forecast.entries.length === 0) {
			return {
				job: "pollenForecast",
				executed: false,
				message: "花粉予報データが取得できませんでした",
			};
		}
		const lines = forecast.entries
			.map((e) => {
				const emoji = POLLEN_LEVEL_EMOJI[e.level] ?? "";
				return `${emoji} ${e.prefecture}（${e.city}）: ${e.level}`;
			})
			.join("\n");
		const text = `🌸 明日（${forecast.dateLabel}）の関東・甲信地方 花粉飛散予報\n${lines}\n<https://tenki.jp/pollen/week/3/|詳細を見る>`;
		await postToSlack(text);
		return {
			job: "pollenForecast",
			executed: true,
			message: `${forecast.entries.length}件の花粉予報を通知しました`,
		};
	} catch (err) {
		logger.error("花粉予報ジョブでエラーが発生しました:", err);
		return {
			job: "pollenForecast",
			executed: false,
			message: `花粉予報の取得に失敗しました: ${
				err instanceof Error ? err.message : "不明なエラー"
			}`,
		};
	}
};
