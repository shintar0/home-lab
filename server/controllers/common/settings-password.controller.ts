import type { Request, Response } from "express";
import {
	settingsPasswordSetupSchema,
	settingsPasswordVerifySchema,
} from "../../../validations/common/settings-password.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { UnauthorizedError } from "../../errors/UnauthorizedError.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import * as settingsPasswordService from "../../services/common/settings-password.service.js";

/**
 * GET /api/common/settings-password/status
 * 設定パスワードが設定済みかどうかを返す
 */
export const getSettingsPasswordStatus = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createSettingsRepository(db);
	const configured =
		await settingsPasswordService.isSettingsPasswordConfigured(repo);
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

	const repo = createSettingsRepository(db);
	const alreadyConfigured =
		await settingsPasswordService.isSettingsPasswordConfigured(repo);

	if (alreadyConfigured) {
		// 変更時は現在のパスワードで認証が必要
		const currentPassword = req.body.currentPassword as string | undefined;
		if (!currentPassword) {
			throw new UnauthorizedError(
				"Current password is required to change the settings password",
			);
		}
		const valid = await settingsPasswordService.verifySettingsPassword(
			repo,
			currentPassword,
		);
		if (!valid) {
			throw new UnauthorizedError("Current password is incorrect");
		}
	}

	await settingsPasswordService.setupSettingsPassword(repo, body.data.password);
	res.status(201).json({ success: true });
};

/**
 * POST /api/common/settings-password/verify
 * 設定パスワードを検証する
 * パスワード不一致時は 401 ではなく 200 { match: false } を返す（コンソールエラー回避）
 */
export const verifySettingsPassword = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = settingsPasswordVerifySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Password is required and must be a string");
	}

	const repo = createSettingsRepository(db);
	const valid = await settingsPasswordService.verifySettingsPassword(
		repo,
		body.data.password,
	);
	res.json({ match: valid });
};
