import type { Request, Response } from "express";
import { InternalServerError } from "../../errors/InternalServerError.js";
import logger from "../../logger.js";
import {
	executeAnniversaryJob,
	executeDinnerRecommendationJob,
	executeGmailNotificationJob,
	executeGrowthJob,
	executeMoneyJob,
} from "../../services/notify/notify.service.js";

/**
 * POST /api/notify/daily/0900 - 毎日9:00に実行する日次通知処理
 * 複数のジョブを順次実行し、各結果をログとして返す
 */
export const sendDaily0900Notification = async (
	_: Request,
	res: Response,
): Promise<void> => {
	try {
		const results = await Promise.all([
			executeAnniversaryJob(),
			executeMoneyJob(),
			executeGrowthJob(),
		]);
		res.status(200).json({ results });
	} catch (error) {
		// 素のErrorはInternalServerErrorでラップしてメッセージを伝播させる
		if (error instanceof InternalServerError) {
			throw error;
		}
		if (error instanceof Error) {
			throw new InternalServerError(error.message);
		}
		throw error;
	}
};

/**
 * POST /api/notify/daily/1200 - 毎日12:00に実行する日次通知処理
 * 複数のジョブを順次実行し、各結果をログとして返す
 */
export const sendDaily1200Notification = async (
	_: Request,
	res: Response,
): Promise<void> => {
	try {
		const results = await Promise.all([executeDinnerRecommendationJob()]);
		res.status(200).json({ results });
	} catch (error) {
		// 素のErrorはInternalServerErrorでラップしてメッセージを伝播させる
		if (error instanceof InternalServerError) {
			throw error;
		}
		if (error instanceof Error) {
			throw new InternalServerError(error.message);
		}
		throw error;
	}
};

export const sendMinutelyNotification = async (): Promise<void> => {
	try {
		const result = await Promise.all([executeGmailNotificationJob()]);
		logger.info("Minutely notification job result:", result);
	} catch (error) {
		// 素のErrorはInternalServerErrorでラップしてメッセージを伝播させる
		if (error instanceof InternalServerError) {
			throw error;
		}
		if (error instanceof Error) {
			throw new InternalServerError(error.message);
		}
		throw error;
	}
};
