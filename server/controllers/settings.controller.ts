import type { Request, Response } from "express";
import * as settingsService from "../services/settings.service.js";
import logger from "../logger.js";

/**
 * GET /api/settings - 設定を取得
 */
export const get = (_: Request, res: Response): void => {
	try {
		const settings = settingsService.getSettings();
		res.json(settings);
	} catch (error) {
		logger.error("Error fetching settings:", error);
		res.status(500).json({ error: "Internal server error" });
	}
};

/**
 * PUT /api/settings - 設定を更新
 */
export const update = (req: Request, res: Response): void => {
	try {
		settingsService.updateSettings(req.body);
		res.json({ success: true, message: "Settings updated" });
	} catch (error) {
		logger.error("Error updating settings:", error);
		res.status(500).json({ error: "Internal server error" });
	}
};
