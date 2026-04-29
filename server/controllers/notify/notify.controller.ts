import { db } from "../../db.js";
import logger from "../../logger.js";
import { createDaysRepository } from "../../repositories/anniversary/days.repository.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import { createChildrenRepository } from "../../repositories/growth/children.repository.js";
import { createMailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";
import { createNotifiedMailRepository } from "../../repositories/mail/notifiedMail.repository.js";
import { createSubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";
import { createRecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import {
	executeAnniversaryJob,
	executeDinnerRecommendationJob,
	executeGmailNotificationJob,
	executeGrowthJob,
	executeMoneyJob,
	executePollenForecastJob,
} from "../../services/notify/notify.service.js";

export const sendMinutelyNotification = async (): Promise<void> => {
	const result = await Promise.all([
		executeGmailNotificationJob(
			createSettingsRepository(db),
			createNotifiedMailRepository(db),
			createMailBlacklistRepository(db),
			createSubjectFilterRepository(db),
		),
	]);
	logger.info("Minutely notification job result:", result);
};

export const runDaily0900Jobs = async () => {
	const results = await Promise.all([
		executeAnniversaryJob(createDaysRepository(db)),
		executeMoneyJob(),
		executeGrowthJob(createChildrenRepository(db)),
	]);
	logger.info("Daily 0900 job results:", results);
	return results;
};

export const runDaily1200Jobs = async () => {
	const results = await Promise.all([
		executeDinnerRecommendationJob(createRecommendationRepository(db)),
	]);
	logger.info("Daily 1200 job results:", results);
	return results;
};

export const runDaily1800Jobs = async () => {
	const results = await Promise.all([executePollenForecastJob()]);
	logger.info("Daily 1800 job results:", results);
	return results;
};
