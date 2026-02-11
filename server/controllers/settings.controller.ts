// server/controllers/settings.controller.ts
import type { Request, Response } from "express";
import logger from "../logger.js";
import * as settingsService from "../services/settings.service.js";

/**
 * GET /api/settings - 設定を取得
 */
export const get = async (_: Request, res: Response): Promise<void> => {
	try {
		const settings = await settingsService.getSettings();
		res.json(settings);
	} catch (error) {
		logger.error("Error fetching settings:", error);
		res.status(500).json({ error: "Internal server error" });
	}
};

/**
 * PUT /api/settings - 設定を更新
 */
export const update = async (req: Request, res: Response): Promise<void> => {
	try {
		await settingsService.updateSettings(req.body);
		res.json({ success: true, message: "Settings updated" });
	} catch (error) {
		logger.error("Error updating settings:", error);
		res.status(500).json({ error: "Internal server error" });
	}
};
