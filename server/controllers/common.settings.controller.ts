import type { Request, Response } from "express";
import { settingContentSchema } from "../../validations/common.settings.js";
import { db } from "../db.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import * as commonSettingsService from "../services/common.settings.service.js";

/**
 * GET /api/common/settings - 全設定を取得
 */
export const getCommonSettings = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const settings = await commonSettingsService.getSettings(db);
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
	const setting = await commonSettingsService.upsertSettings(db, body.data);
	res.json(setting);
};
