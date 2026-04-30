import { InternalServerError } from "../../errors/InternalServerError.js";
import { fetchMessageDetail, fetchUnreadMessages } from "../../lib/gmail.js";
import {
	fetchKantoPollenForecast,
	POLLEN_LEVEL_EMOJI,
} from "../../lib/pollen.js";
import logger from "../../logger.js";
import type { DaysRepository } from "../../repositories/anniversary/days.repository.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import type { ChildrenRepository } from "../../repositories/growth/children.repository.js";
import type { MailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";
import type { NotifiedMailRepository } from "../../repositories/mail/notifiedMail.repository.js";
import type { SubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";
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
import { getSettingByKey, upsertSettings } from "../common/settings.service.js";
import { getBlacklistedEmails } from "../mail/mailBlacklist.service.js";
import {
	getNotifiedMails,
	insertNotifiedMail,
} from "../mail/notifiedMail.service.js";
import { getSubjectFilterKeywords } from "../mail/subjectFilter.service.js";

/** OAuthエラー通知済みフラグのキー */
const GMAIL_OAUTH_ERROR_NOTIFIED_KEY = "notify.gmail_oauth_error_notified";

/** Gmail OAuth エラー時のSlack通知メッセージ */
const GMAIL_OAUTH_ERROR_MESSAGE =
	"⚠️ Gmail の OAuth リフレッシュトークンが失効しました。再認証が必要です。\n`scripts/get_token.ts` を実行して新しいトークンを取得してください。";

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
	const text = `🎉 今日は記念日です！\n${nameList}\n<https://home-lab.fly.dev/anniversary|アプリを開く>`;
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
	const text = `💰 今日は毎月第二月曜日です。先月分の収支を入力してください。\n<https://home-lab.fly.dev/money/edit|アプリを開く>`;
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
			const text = `🎉 ${child.name}${honorificTitle}は${age}歳の誕生日です！\n<https://home-lab.fly.dev/growth/${child.id}|アプリを開く>`;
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
				const text = `🎉 ${child.name}${honorificTitle}は生後${monthlyAge}ヶ月です！\n<https://home-lab.fly.dev/growth/${child.id}|アプリを開く>`;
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
			const text = `🎉 ${child.name}${honorificTitle}は生後${daysSinceBirth}日です！\n<https://home-lab.fly.dev/growth/${child.id}|アプリを開く>`;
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
	const text = `🍽️ 今夜のおすすめ晩御飯はこちら！\n${menuList}\n<https://home-lab.fly.dev/recipe|アプリを開く>`;
	await postToSlack(text);
	return {
		job: "dinnerRecommendation",
		executed: true,
		message: `${recommendations.length}件の晩御飯おすすめを通知しました`,
	};
};

/**
 * Gmail通知ジョブ-新着メールがある場合に通知する
 */
export const executeGmailNotificationJob = async (
	settingsRepo: SettingsRepository,
	notifiedMailRepo: NotifiedMailRepository,
	blacklistRepo: MailBlacklistRepository,
	subjectFilterRepo: SubjectFilterRepository,
): Promise<NotifyJobResult> => {
	const enabledSetting = await getSettingByKey(
		settingsRepo,
		"notify.gmail.enabled",
	);
	if (enabledSetting?.value === "false") {
		return {
			job: "gmailNotification",
			executed: false,
			message: "通知が無効になっています",
		};
	}
	// 未読のメールを取得（リフレッシュトークン失効時はSlack通知して終了）
	let unreadMessages: Awaited<ReturnType<typeof fetchUnreadMessages>>;
	try {
		unreadMessages = await fetchUnreadMessages();
	} catch (err) {
		if (err instanceof Error && err.message === "invalid_grant") {
			// 既通知フラグを確認して、未通知の場合のみSlack送信する（重複通知防止）
			let hasNotificationFlag = false;
			try {
				const notified = await getSettingByKey(
					settingsRepo,
					GMAIL_OAUTH_ERROR_NOTIFIED_KEY,
				);
				hasNotificationFlag = notified?.value === "true";
				if (!hasNotificationFlag) {
					await postToSlack(GMAIL_OAUTH_ERROR_MESSAGE);
					await upsertSettings(settingsRepo, {
						key: GMAIL_OAUTH_ERROR_NOTIFIED_KEY,
						value: "true",
					});
				}
			} catch (dbErr) {
				// DB接続エラーの場合はログに記録
				logger.error("Settings repository error in Gmail job:", dbErr);
				// DB取得に失敗した場合、Slack通知は試みない（重複通知を防ぐため）
				// フラグの状態が不確実なため、通知スキップが安全
			}
			return {
				job: "gmailNotification",
				executed: false,
				message: "リフレッシュトークンが失効しています",
			};
		}
		throw err;
	}
	// 認証回復後（fetchUnreadMessages成功）はフラグが立っている場合のみリセット（不要なDB書き込みを防ぐ）
	try {
		const notifiedFlag = await getSettingByKey(
			settingsRepo,
			GMAIL_OAUTH_ERROR_NOTIFIED_KEY,
		);
		if (notifiedFlag?.value === "true") {
			await upsertSettings(settingsRepo, {
				key: GMAIL_OAUTH_ERROR_NOTIFIED_KEY,
				value: "false",
			});
		}
	} catch (dbErr) {
		// DB接続エラーの場合はログに記録して続行する（通知処理は中断しない）
		logger.error("Settings repository error in Gmail job (recovery):", dbErr);
	}
	if (unreadMessages.length === 0) {
		return {
			job: "gmailNotification",
			executed: false,
			message: "未読メールはありません",
		};
	}
	// DBに保存しているメールのIDとGmail APIから取得したメールのIDを比較して
	const results = await Promise.all(
		unreadMessages.map(async (msg) => {
			// null を除外して undefined に統一する
			const rows = await getNotifiedMails(
				notifiedMailRepo,
				msg.id ?? undefined,
			);
			return { msg, isNew: rows.length === 0 };
		}),
	);
	// DBに存在しないメールがあれば新着メールとみなす
	const newMails = results.filter((r) => r.isNew).map((r) => r.msg);
	if (newMails.length === 0) {
		return {
			job: "gmailNotification",
			executed: false,
			message: "新着メールはありません",
		};
	}

	// ブラックリストのメールアドレス一覧と件名フィルターキーワード一覧を取得して除外する
	const [blacklistedEmails, rawSubjectKeywords] = await Promise.all([
		getBlacklistedEmails(blacklistRepo),
		getSubjectFilterKeywords(subjectFilterRepo),
	]);
	// キーワードをあらかじめ小文字化しておく（ループ内での繰り返し変換を避けるため）
	const subjectKeywords = rawSubjectKeywords.map((kw) => kw.toLowerCase());

	// 新着メールがあれば詳細を取得し、Slackに通知する
	let notifiedCount = 0;
	let blacklistedCount = 0;
	for (const mail of newMails) {
		// id が存在しないメールはスキップする（型上は null | undefined の可能性がある）
		if (!mail.id) continue;
		const detail = await fetchMessageDetail(mail.id);
		// ブラックリストに登録されているメールアドレスからのメールはスキップする
		if (blacklistedEmails.some((bl) => detail.from.includes(bl))) {
			blacklistedCount++;
			// 通知済みとしてDBに保存（次回実行時に再度ブラックリスト判定しないようにするため）
			await insertNotifiedMail(notifiedMailRepo, {
				message_id: mail.id,
				from: detail.from,
				subject: detail.subject,
			});
			continue;
		}
		// 件名フィルターに登録されているキーワードが件名に含まれるメールはスキップする（大文字小文字区別なし）
		const subjectLower = detail.subject.toLowerCase();
		if (subjectKeywords.some((kw) => subjectLower.includes(kw))) {
			blacklistedCount++;
			// 通知済みとしてDBに保存（次回実行時に再度フィルター判定しないようにするため）
			await insertNotifiedMail(notifiedMailRepo, {
				message_id: mail.id,
				from: detail.from,
				subject: detail.subject,
			});
			continue;
		}
		const text = `📧 新着メールがあります！\n件名: ${detail.subject}\n送信者: ${detail.from}\n<https://home-lab.fly.dev/mail|アプリを開く>`;
		await postToSlack(text);
		// 通知済みとしてDBに保存（次回実行時に重複通知しないようにするため）
		await insertNotifiedMail(notifiedMailRepo, {
			message_id: mail.id,
			from: detail.from,
			subject: detail.subject,
		});
		notifiedCount++;
	}

	if (blacklistedCount > 0) {
		logger.info(
			`Gmail通知ジョブ: ブラックリストにより ${blacklistedCount} 件の通知をスキップしました`,
		);
	}

	if (notifiedCount === 0) {
		return {
			job: "gmailNotification",
			executed: false,
			message: `新着メールはありません（ブラックリストによりスキップ: ${blacklistedCount}件）`,
		};
	}
	return {
		job: "gmailNotification",
		executed: true,
		message: `${notifiedCount}件の新着メールを通知しました（ブラックリストによりスキップ: ${blacklistedCount}件）`,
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
