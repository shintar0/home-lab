import type { Request, Response } from "express";
import {
	settingsPasswordSetupSchema,
	settingsPasswordVerifySchema,
} from "../../../validations/common/settings-password.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { UnauthorizedError } from "../../errors/UnauthorizedError.js";
import * as settingsPasswordService from "../../services/common/settings-password.service.js";

/**
 * GET /api/common/settings-password/status
 * 設定パスワードが設定済みかどうかを返す
 */
export const getSettingsPasswordStatus = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const configured =
		await settingsPasswordService.isSettingsPasswordConfigured(db);
	res.json({ configured });
};

/**
 * POST /api/common/settings-password/setup
 * 設定パスワードを設定または変更する
 * 既存パスワードが設定済みの場合は currentPassword による確認が必要
 */
export const setupSettingsPassword = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = settingsPasswordSetupSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid password data");
	}

	const alreadyConfigured =
		await settingsPasswordService.isSettingsPasswordConfigured(db);

	if (alreadyConfigured) {
		// 変更時は現在のパスワードで認証が必要
		const currentPassword = req.body.currentPassword as string | undefined;
		if (!currentPassword) {
			throw new UnauthorizedError(
				"Current password is required to change the settings password",
			);
		}
		const valid = await settingsPasswordService.verifySettingsPassword(
			db,
			currentPassword,
		);
		if (!valid) {
			throw new UnauthorizedError("Current password is incorrect");
		}
	}

	await settingsPasswordService.setupSettingsPassword(db, body.data.password);
	res.status(201).json({ success: true });
};

/**
 * POST /api/common/settings-password/verify
 * 設定パスワードを検証する
 */
export const verifySettingsPassword = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = settingsPasswordVerifySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Password is required and must be a string");
	}

	const valid = await settingsPasswordService.verifySettingsPassword(
		db,
		body.data.password,
	);
	if (!valid) {
		throw new UnauthorizedError("Password is incorrect");
	}

	res.json({ success: true });
};
