import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import * as tokenService from "../services/authentication/token.service.js";

const isAuthBypassEnabled = process.env.AUTH_BYPASS === "true";

/**
 * セッション認証ミドルウェア（CUD操作用）
 * 顔認証で発行した JWT を Bearer トークンとして検証する
 */
export const sessionAuth = async (
	req: Request,
	_res: Response,
	next: NextFunction,
): Promise<void> => {
	try {
		// AUTH_BYPASS=true の場合はセッション認証をスキップする
		// 自宅サーバ（LAN 内専用）のように、外部公開しない構成でのみ使用する
		if (isAuthBypassEnabled) {
			return next();
		}

		const authHeader = req.headers.authorization;
		const token = authHeader?.startsWith("Bearer ")
			? authHeader.slice(7)
			: undefined;

		if (!token) {
			// throwではなくnext(error)でExpressのエラーハンドラーに委譲する
			return next(new UnauthorizedError("認証が必要です"));
		}

		const valid = await tokenService.verifySessionToken(token);
		if (!valid) {
			return next(new UnauthorizedError("セッションが無効または期限切れです"));
		}

		next();
	} catch (err) {
		next(err);
	}
};
