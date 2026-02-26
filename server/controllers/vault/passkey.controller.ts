import type {
	AuthenticationResponseJSON,
	RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/util.js";
import {
	registerFinishSchema,
	verifyFinishSchema,
} from "../../../validations/vault/passkey.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { UnauthorizedError } from "../../errors/UnauthorizedError.js";
import * as passkeyService from "../../services/vault/passkey.service.js";
import * as tokenService from "../../services/vault/token.service.js";

/**
 * GET /api/vault/passkey/register/begin
 * パスキー登録オプション（チャレンジ）を発行する
 */
export const beginRegister = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const options = await passkeyService.beginRegistration(db);
	res.json(options);
};

/**
 * POST /api/vault/passkey/register/finish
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

	await passkeyService.finishRegistration(
		db,
		body.data.response as unknown as RegistrationResponseJSON,
		body.data.name ?? "デバイス",
	);
	res.status(201).json({ verified: true });
};

/**
 * GET /api/vault/passkey/verify/begin
 * パスキー認証オプション（チャレンジ）を発行する
 */
export const beginVerify = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const options = await passkeyService.beginAuthentication(db);
	res.json(options);
};

/**
 * POST /api/vault/passkey/verify/finish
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

	const result = await passkeyService.finishAuthentication(
		db,
		body.data.response as unknown as AuthenticationResponseJSON,
	);

	if (!result.verified) {
		throw new UnauthorizedError("認証に失敗しました");
	}

	const sessionToken = await tokenService.issueSessionToken();
	res.json({ sessionToken });
};

/**
 * GET /api/vault/passkey
 * 登録済みパスキーの一覧を取得する
 */
export const listPasskeys = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const keys = await passkeyService.listPasskeys(db);
	res.json(keys);
};

/**
 * DELETE /api/vault/passkey/:id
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

	await passkeyService.removePasskey(db, params.data.id);
	res.status(204).send();
};
