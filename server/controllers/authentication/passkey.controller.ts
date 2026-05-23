import type {
	AuthenticationResponseJSON,
	RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { Request, Response } from "express";
import {
	beginInitialRegisterSchema,
	registerFinishSchema,
	verifyFinishSchema,
} from "../../../validations/authentication/passkey.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { UnauthorizedError } from "../../errors/UnauthorizedError.js";
import { createPasskeyRepository } from "../../repositories/authentication/passkey.repository.js";
import * as passkeyService from "../../services/authentication/passkey.service.js";
import * as tokenService from "../../services/authentication/token.service.js";

const getClientOrigin = (req: Request): string | undefined => {
	const originFromHeader = req.get("x-client-origin")?.trim();
	if (originFromHeader) {
		return originFromHeader;
	}

	const origin = req.get("origin")?.trim();
	if (origin) {
		return origin;
	}

	return undefined;
};

/**
 * GET /api/authentication/passkey/exists
 * パスキーが1件以上存在するかどうかを返す（認証不要）
 */
export const checkPasskeyExists = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createPasskeyRepository(db);
	const exists = await passkeyService.passkeyExists(repo);
	res.json({ exists });
};

/**
 * POST /api/authentication/passkey/register/begin-initial
 * 管理者コードを検証して初回パスキー登録チャレンジを発行する（認証不要）
 */
export const beginInitialRegister = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = beginInitialRegisterSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("無効なリクエストボディです");
	}

	try {
		const repo = createPasskeyRepository(db);
		const rpConfig = passkeyService.resolveRpConfig(getClientOrigin(req));
		const options = await passkeyService.beginInitialRegistration(
			repo,
			body.data.adminCode,
			rpConfig,
		);
		res.json(options);
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		// 管理者番号不一致は 401、既存パスキーあり等は 400
		if (message.includes("管理者番号")) {
			throw new UnauthorizedError(message);
		}
		throw new BadRequestError(message);
	}
};

/**
 * GET /api/authentication/passkey/register/begin
 * パスキー登録オプション（チャレンジ）を発行する
 */
export const beginRegister = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const repo = createPasskeyRepository(db);
	const rpConfig = passkeyService.resolveRpConfig(getClientOrigin(req));
	const options = await passkeyService.beginRegistrationWithConfig(
		repo,
		rpConfig,
	);
	res.json(options);
};

/**
 * POST /api/authentication/passkey/register/finish
 * ブラウザからの登録レスポンスを検証して公開鍵を保存する
 */
export const finishRegister = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = registerFinishSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("無効なリクエストボディです");
	}

	const repo = createPasskeyRepository(db);
	const rpConfig = passkeyService.resolveRpConfig(getClientOrigin(req));
	await passkeyService.finishRegistration(
		repo,
		body.data.response as unknown as RegistrationResponseJSON,
		body.data.name ?? "デバイス",
		rpConfig,
	);
	res.status(201).json({ verified: true });
};

/**
 * GET /api/authentication/passkey/verify/begin
 * パスキー認証オプション（チャレンジ）を発行する
 */
export const beginVerify = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const repo = createPasskeyRepository(db);
	const rpConfig = passkeyService.resolveRpConfig(getClientOrigin(req));
	const options = await passkeyService.beginAuthenticationWithConfig(
		repo,
		rpConfig,
	);
	res.json(options);
};

/**
 * POST /api/authentication/passkey/verify/finish
 * ブラウザからの認証レスポンスを検証してセッショントークンを返す
 */
export const finishVerify = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = verifyFinishSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("無効なリクエストボディです");
	}

	const repo = createPasskeyRepository(db);
	const rpConfig = passkeyService.resolveRpConfig(getClientOrigin(req));
	const result = await passkeyService.finishAuthentication(
		repo,
		body.data.response as unknown as AuthenticationResponseJSON,
		rpConfig,
	);

	if (!result.verified) {
		throw new UnauthorizedError("認証に失敗しました");
	}

	const sessionToken = await tokenService.issueSessionToken();
	res.json({ sessionToken });
};

/**
 * GET /api/authentication/passkey
 * 登録済みパスキーの一覧を取得する
 */
export const listPasskeys = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createPasskeyRepository(db);
	const keys = await passkeyService.listPasskeys(repo);
	res.json(keys);
};

/**
 * DELETE /api/authentication/passkey/:id
 * 指定のパスキーを削除する
 */
export const deletePasskey = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("無効なID パラメータです");
	}

	const repo = createPasskeyRepository(db);
	await passkeyService.removePasskey(repo, params.data.id);
	res.status(204).send();
};
