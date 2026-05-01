import { db } from "../../db.js";
import logger from "../../logger.js";
import { createDaysRepository } from "../../repositories/anniversary/days.repository.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import { createChildrenRepository } from "../../repositories/growth/children.repository.js";
import { createInvestmentTrustRepository } from "../../repositories/investment/investmentTrust.repository.js";
import { createMailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";
import { createNotifiedMailRepository } from "../../repositories/mail/notifiedMail.repository.js";
import { createSubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";
import { createRecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import { executeBillingCheckJob } from "../../services/billing/cloud-billing.service.js";
import { executeInvestmentTrustJob } from "../../services/notify/investmentTrust.notify.service.js";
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
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([
		executeAnniversaryJob(settingsRepo, createDaysRepository(db)),
		executeMoneyJob(settingsRepo),
		executeGrowthJob(settingsRepo, createChildrenRepository(db)),
		executeInvestmentTrustJob(
			settingsRepo,
			createInvestmentTrustRepository(db),
		),
	]);
	logger.info("Daily 0900 job results:", results);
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
	logger.info("Daily 1200 job results:", results);
	return results;
};

export const runDaily1800Jobs = async () => {
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([executePollenForecastJob(settingsRepo)]);
	logger.info("Daily 1800 job results:", results);
	return results;
};

export const runDaily2100Jobs = async () => {
	const settingsRepo = createSettingsRepository(db);
	const results = await Promise.all([executeBillingCheckJob(settingsRepo)]);
	logger.info("Daily 2100 job results:", results);
	return results;
};
