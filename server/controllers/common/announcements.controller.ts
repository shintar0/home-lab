import type { Request, Response } from "express";
import { db } from "../../db.js";
import * as announcementsService from "../../services/common/announcements.service.js";

/**
 * GET /api/common/announcements - アクティブなアナウンス一覧を取得
 */
export const getAnnouncements = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const announcements = await announcementsService.getAnnouncements(db);
	res.json(announcements);
};
