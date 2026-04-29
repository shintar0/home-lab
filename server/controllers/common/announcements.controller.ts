import type { Request, Response } from "express";
import { db } from "../../db.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import * as announcementsService from "../../services/common/announcements.service.js";

/**
 * GET /api/common/announcements - アクティブなアナウンス一覧を取得
 */
export const getAnnouncements = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createSettingsRepository(db);
	const announcements = await announcementsService.getAnnouncements(repo);
	res.json(announcements);
};
