import type { Request, Response } from "express";
import { InternalServerError } from "../../errors/InternalServerError.js";

const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;

/**
 * POST /api/notify/monthly - Slackへ月次リマインド通知を送信
 */
export const sendMonthlyNotification = async (
	_: Request,
	res: Response,
): Promise<void> => {
	if (!SLACK_WEBHOOK_URL) {
		throw new InternalServerError("SLACK_WEBHOOK_URL が設定されていません");
	}

	const message = {
		text: "📋 今月の入力をお忘れなく！\n<https://home-lab.fly.dev|アプリを開く>",
	};

	const response = await fetch(SLACK_WEBHOOK_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(message),
	});

	if (!response.ok) {
		throw new InternalServerError(
			`Slack通知の送信に失敗しました: ${response.status}`,
		);
	}

	res.status(200).json({ status: "ok" });
};
