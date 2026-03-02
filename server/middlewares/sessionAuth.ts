import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import * as tokenService from "../services/authentication/token.service.js";

/**
 * セッション認証ミドルウェア（CUD操作用）
 * 顔認証で発行した JWT を Bearer トークンとして検証する
 */
export const sessionAuth = async (
	req: Request,
	_res: Response,
	next: NextFunction,
): Promise<void> => {
	const authHeader = req.headers.authorization;
	const token = authHeader?.startsWith("Bearer ")
		? authHeader.slice(7)
		: undefined;

	if (!token) {
		throw new UnauthorizedError("認証が必要です");
	}

	const valid = await tokenService.verifySessionToken(token);
	if (!valid) {
		throw new UnauthorizedError("セッションが無効または期限切れです");
	}

	next();
};
