import logger from "../../logger.js";
import {
	executeAnniversaryJob,
	executeDinnerRecommendationJob,
	executeGmailNotificationJob,
	executeGrowthJob,
	executeMoneyJob,
	executePollenForecastJob,
} from "../../services/notify/notify.service.js";

export const sendMinutelyNotification = async (): Promise<void> => {
	const result = await Promise.all([executeGmailNotificationJob()]);
	logger.info("Minutely notification job result:", result);
};

export const runDaily0900Jobs = async () => {
	const results = await Promise.all([
		executeAnniversaryJob(),
		executeMoneyJob(),
		executeGrowthJob(),
	]);
	logger.info("Daily 0900 job results:", results);
	return results;
};

export const runDaily1200Jobs = async () => {
	const results = await Promise.all([executeDinnerRecommendationJob()]);
	logger.info("Daily 1200 job results:", results);
	return results;
};

export const runDaily1800Jobs = async () => {
	const results = await Promise.all([executePollenForecastJob()]);
	logger.info("Daily 1800 job results:", results);
	return results;
};
