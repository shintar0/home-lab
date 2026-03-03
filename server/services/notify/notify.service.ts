import { db } from "../../db.js";
import { InternalServerError } from "../../errors/InternalServerError.js";
import { getTodayAnniversaryDays } from "../../services/anniversary/days.service.js";
import { isSecondMonday } from "../../utils/date.js";

/** 各ジョブの実行結果を表す型 */
export type DailyJobResult = {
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
export const executeAnniversaryJob = async (): Promise<DailyJobResult> => {
	const todayAnniversaries = await getTodayAnniversaryDays(db);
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
export const executeMoneyJob = async (): Promise<DailyJobResult> => {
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
