import type { Request, Response } from "express";
import { settingContentSchema } from "../../../validations/common/settings.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import * as settingsService from "../../services/common/settings.service.js";

/**
 * GET /api/common/settings - 全設定を取得
 */
export const getCommonSettings = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createSettingsRepository(db);
	const settings = await settingsService.getSettings(repo);
	res.json(settings);
};

/**
 * PUT /api/common/settings - UPSERT（更新または作成）
 */
export const upsertCommonSetting = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = settingContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid settings data");
	}
	const repo = createSettingsRepository(db);
	const setting = await settingsService.upsertSettings(repo, body.data);
	res.json(setting);
};
