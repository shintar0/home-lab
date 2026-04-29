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
 * GET /api/common/super-secret-password/status
 * スーパーシークレットパスワードが設定済みかどうかを返す
 */
export const getSuperSecretPasswordStatus = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createSettingsRepository(db);
	const configured =
		await settingsPasswordService.isSuperSecretPasswordConfigured(repo);
	res.json({ configured });
};

/**
 * POST /api/common/super-secret-password/setup
 * スーパーシークレットパスワードを設定または変更する
 * 既存パスワードが設定済みの場合は currentPassword による確認が必要
 */
export const setupSuperSecretPassword = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = settingsPasswordSetupSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid password data");
	}

	const repo = createSettingsRepository(db);
	const alreadyConfigured =
		await settingsPasswordService.isSuperSecretPasswordConfigured(repo);

	if (alreadyConfigured) {
		// 変更時は現在のパスワードで認証が必要
		const currentPassword = req.body.currentPassword as string | undefined;
		if (!currentPassword) {
			throw new UnauthorizedError(
				"Current password is required to change the super secret password",
			);
		}
		const valid = await settingsPasswordService.verifySuperSecretPassword(
			repo,
			currentPassword,
		);
		if (!valid) {
			throw new UnauthorizedError("Current password is incorrect");
		}
	}

	await settingsPasswordService.setupSuperSecretPassword(
		repo,
		body.data.password,
	);
	res.status(201).json({ success: true });
};

/**
 * POST /api/common/super-secret-password/verify
 * スーパーシークレットパスワードを検証する
 * パスワード不一致時は 401 ではなく 200 { match: false } を返す（コンソールエラー回避）
 */
export const verifySuperSecretPassword = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = settingsPasswordVerifySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Password is required and must be a string");
	}

	const repo = createSettingsRepository(db);
	const valid = await settingsPasswordService.verifySuperSecretPassword(
		repo,
		body.data.password,
	);
	res.json({ match: valid });
};
