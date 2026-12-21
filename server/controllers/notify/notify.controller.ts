import { db } from "../../db.js";
import logger from "../../logger.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import {
	executeMoneyJob,
	executePollenForecastJob,
} from "../../services/notify/notify.service.js";

export const runDaily0900Jobs = async () => {
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([executeMoneyJob(settingsRepo)]);
	logger.info("[cron] Daily 0900 job results:", results);
	return results;
};

export const runDaily1800Jobs = async () => {
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([executePollenForecastJob(settingsRepo)]);
	logger.info("[cron] Daily 1800 job results:", results);
	return results;
};
