import { InternalServerError } from "../../errors/InternalServerError.js";
import {
	fetchKantoPollenForecast,
	POLLEN_LEVEL_EMOJI,
} from "../../lib/pollen.js";
import logger from "../../logger.js";
import type { DaysRepository } from "../../repositories/anniversary/days.repository.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import type { ChildrenRepository } from "../../repositories/growth/children.repository.js";
import type { RecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import { getTodayAnniversaryDays } from "../../services/anniversary/days.service.js";
import { getChildren } from "../../services/growth/children.service.js";
import { getRandomRecommendations } from "../../services/recipe/recommendation.service.js";
import {
	getAge,
	getElapsedDays,
	getMonthlyAge,
	isBirthday,
	isMonthlyAnniversary,
	isSecondMonday,
} from "../../utils/date.js";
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
 * 記念日通知ジョブ
 */
export const executeAnniversaryJob = async (
	settingsRepo: SettingsRepository,
	daysRepo: DaysRepository,
): Promise<NotifyJobResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.anniversary.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "anniversary",
			executed: false,
			message: "通知が無効になっています",
		};
	}
	const todayAnniversaries = await getTodayAnniversaryDays(daysRepo);
	if (todayAnniversaries.length === 0) {
		return {
			job: "anniversary",
			executed: false,
			message: "今日の記念日はありません",
		};
	}
	const nameList = todayAnniversaries
		.map((item) => `・${item.day.name}`)
		.join("\n");
	const text = `🎉 今日は記念日です！\n${nameList}\n<${getAppBaseUrl()}/anniversary|アプリを開く>`;
	await postToSlack(text);
	return {
		job: "anniversary",
		executed: true,
		message: `${todayAnniversaries.length}件の記念日を通知しました`,
	};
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
 * growth: 成長お祝いジョブ
 */
export const executeGrowthJob = async (
	settingsRepo: SettingsRepository,
	childrenRepo: ChildrenRepository,
): Promise<NotifyJobResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.growth.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "growth",
			executed: false,
			message: "通知が無効になっています",
		};
	}
	// 祝福する日齢
	const targetDays = [
		50, 100, 150, 200, 250, 300, 350, 400, 500, 600, 700, 800, 900, 1000,
	];
	// 祝福する月齢（1~36ヶ月）
	const targetMonths = Array.from({ length: 36 }, (_, i) => i + 1);

	const children = await getChildren(childrenRepo);
	if (children.length === 0) {
		return {
			job: "growth",
			executed: false,
			message: "子供のデータがありません",
		};
	}
	for (const child of children) {
		const honorificTitle = child.sex === "male" ? "くん" : "ちゃん";
		// 年齢: 誕生日通知
		const isBirthDay = isBirthday(child.birth_date);
		if (isBirthDay) {
			const age = getAge(child.birth_date);
			const text = `🎉 ${child.name}${honorificTitle}は${age}歳の誕生日です！\n<${getAppBaseUrl()}/growth/${child.id}|アプリを開く>`;
			await postToSlack(text);
			return {
				job: "growth",
				executed: true,
				message: `${child.name}の${age}歳の誕生日を通知しました`,
			};
		}
		// 月齢: 生後何ヶ月かを計算して祝福対象か判定
		const isMonthlyAnniversaryDay = isMonthlyAnniversary(child.birth_date);
		if (isMonthlyAnniversaryDay) {
			const monthlyAge = getMonthlyAge(child.birth_date);
			// 祝福対象の月齢か判定
			if (targetMonths.includes(monthlyAge)) {
				const text = `🎉 ${child.name}${honorificTitle}は生後${monthlyAge}ヶ月です！\n<${getAppBaseUrl()}/growth/${child.id}|アプリを開く>`;
				await postToSlack(text);
				return {
					job: "growth",
					executed: true,
					message: `${child.name}の生後${monthlyAge}ヶ月を通知しました`,
				};
			}
		}
		// 日齢: 生後何日かを計算して祝福対象か判定
		const daysSinceBirth = getElapsedDays(child.birth_date);
		// 祝福対象の日齢か判定
		if (targetDays.includes(daysSinceBirth)) {
			const text = `🎉 ${child.name}${honorificTitle}は生後${daysSinceBirth}日です！\n<${getAppBaseUrl()}/growth/${child.id}|アプリを開く>`;
			await postToSlack(text);
			return {
				job: "growth",
				executed: true,
				message: `${child.name}の生後${daysSinceBirth}日を通知しました`,
			};
		}
	}
	return {
		job: "growth",
		executed: false,
		message: "今日のお祝い対象はありません",
	};
};

/**
 * 晩御飯おすすめ通知ジョブ
 * 1ヶ月以上食べていないメニューからランダムに最大5件選んで通知する
 */
export const executeDinnerRecommendationJob = async (
	settingsRepo: SettingsRepository,
	recommendationRepo: RecommendationRepository,
): Promise<NotifyJobResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.dinnerRecommendation.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "dinnerRecommendation",
			executed: false,
			message: "通知が無効になっています",
		};
	}
	const recommendations = await getRandomRecommendations(recommendationRepo, 5);
	if (recommendations.length === 0) {
		return {
			job: "dinnerRecommendation",
			executed: false,
			message: "おすすめできるメニューがありません",
		};
	}
	const menuList = recommendations
		.map((r, i) => {
			const days =
				r.days_since_last_ate !== null
					? `${r.days_since_last_ate}日前に食べました`
					: "未食";
			return `${i + 1}. ${r.menu_name}（${days}）`;
		})
		.join("\n");
	const text = `🍽️ 今夜のおすすめ晩御飯はこちら！\n${menuList}\n<${getAppBaseUrl()}/recipe|アプリを開く>`;
	await postToSlack(text);
	return {
		job: "dinnerRecommendation",
		executed: true,
		message: `${recommendations.length}件の晩御飯おすすめを通知しました`,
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
