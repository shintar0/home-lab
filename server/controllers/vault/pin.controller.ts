import type { Request, Response } from "express";
import {
	pinSetupSchema,
	pinVerifySchema,
} from "../../../validations/vault/pin.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { UnauthorizedError } from "../../errors/UnauthorizedError.js";
import * as pinService from "../../services/vault/pin.service.js";
import * as tokenService from "../../services/vault/token.service.js";

/**
 * GET /api/vault/status
 * 認証設定の状態（パスキー登録有無・PIN 設定有無）を返す
 */
export const getVaultStatus = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const pinConfigured = await pinService.isPinConfigured(db);
	res.json({ pinConfigured });
};

/**
 * POST /api/vault/pin/setup
 * PIN を設定または更新する
 */
export const setupPin = async (req: Request, res: Response): Promise<void> => {
	const body = pinSetupSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("PIN は 4〜8 桁の数字で入力してください");
	}

	await pinService.setupPin(db, body.data.pin);
	res.status(201).json({ success: true });
};

/**
 * POST /api/vault/pin/verify
 * PIN を検証してセッショントークンを返す
 */
export const verifyPin = async (req: Request, res: Response): Promise<void> => {
	const body = pinVerifySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("PIN は 4〜8 桁の数字で入力してください");
	}

	const valid = await pinService.verifyPin(db, body.data.pin);
	if (!valid) {
		throw new UnauthorizedError("PIN が正しくありません");
	}

	const sessionToken = await tokenService.issueSessionToken();
	res.json({ sessionToken });
};
