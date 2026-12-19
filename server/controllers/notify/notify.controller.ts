import { db } from "../../db.js";
import logger from "../../logger.js";
import { createDaysRepository } from "../../repositories/anniversary/days.repository.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import { createChildrenRepository } from "../../repositories/growth/children.repository.js";
import { createRecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import {
	executeAnniversaryJob,
	executeDinnerRecommendationJob,
	executeGrowthJob,
	executeMoneyJob,
	executePollenForecastJob,
} from "../../services/notify/notify.service.js";

export const runDaily0900Jobs = async () => {
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([
		executeAnniversaryJob(settingsRepo, createDaysRepository(db)),
		executeMoneyJob(settingsRepo),
		executeGrowthJob(settingsRepo, createChildrenRepository(db)),
	]);
	logger.info("[cron] Daily 0900 job results:", results);
	return results;
};

export const runDaily1200Jobs = async () => {
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([
		executeDinnerRecommendationJob(
			settingsRepo,
			createRecommendationRepository(db),
		),
	]);
	logger.info("[cron] Daily 1200 job results:", results);
	return results;
};

export const runDaily1800Jobs = async () => {
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([executePollenForecastJob(settingsRepo)]);
	logger.info("[cron] Daily 1800 job results:", results);
	return results;
};
