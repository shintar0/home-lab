import type { Request, Response } from "express";
import { db } from "../../db.js";
import { InternalServerError } from "../../errors/InternalServerError.js";
import logger from "../../logger.js";
import { getTodayAnniversaryDays } from "../../services/anniversary/days.service.js";

/** 各ジョブの実行結果を表す型 */
type DailyJobResult = {
	job: string;
	executed: boolean;
	message: string;
};

/**
 * Slackへメッセージを送信する内部ヘルパー
 * SLACK_WEBHOOK_URL は呼び出し時に都度参照する（テスト時の差し替え対応）
 */
const postToSlack = async (text: string): Promise<void> => {
	// モジュールキャッシュを避けるため実行時に env を参照する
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
 * POST /api/notify/monthly - Slackへ月次リマインド通知を送信
 */
export const sendMonthlyNotification = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const message =
		"📋 今月の入力をお忘れなく！\n<https://home-lab.fly.dev|アプリを開く>";
	await postToSlack(message);
	res.status(200).json({ status: "ok" });
};

/**
 * POST /api/notify/daily - 毎日9:00に実行する日次通知処理
 * 複数のジョブを順次実行し、各結果をログとして返す
 *   - anniversary: 今日が記念日の場合にSlack通知を送信
 */
export const sendDailyNotification = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const results: DailyJobResult[] = [];

	// --- ジョブ: anniversary ---
	const todayAnniversaries = await getTodayAnniversaryDays(db);

	if (todayAnniversaries.length === 0) {
		// 今日の記念日がなければ未実行として記録
		results.push({
			job: "anniversary",
			executed: false,
			message: "今日の記念日はありません",
		});
	} else {
		// 記念日名を列挙してSlack通知を送信
		const nameList = todayAnniversaries
			.map((item) => `・${item.day.name}`)
			.join("\n");
		const text = `🎉 今日は記念日です！\n${nameList}\n<https://home-lab.fly.dev|アプリを開く>`;
		await postToSlack(text);
		results.push({
			job: "anniversary",
			executed: true,
			message: `${todayAnniversaries.length}件の記念日を通知しました`,
		});
	}
	res.status(200).json({ results });
};
