import logger from "../../logger.js";
import {
	executeMoneyJob,
	executePollenForecastJob,
} from "../../services/notify/notify.service.js";

export const runDaily0900Jobs = async () => {
	const results = await Promise.all([executeMoneyJob()]);
	logger.info("[cron] Daily 0900 job results:", results);
	return results;
};

export const runDaily1800Jobs = async () => {
	const results = await Promise.all([executePollenForecastJob()]);
	logger.info("[cron] Daily 1800 job results:", results);
	return results;
};
