import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";

/**
 * Bearer トークン認証ミドルウェア
 * 環境変数 NOTIFY_SECRET と Authorization ヘッダーのトークンを照合する
 */
export const bearerAuth = (
	req: Request,
	_res: Response,
	next: NextFunction,
): void => {
	const secret = process.env.NOTIFY_SECRET;
	if (!secret) {
		// サーバー側の設定漏れは即エラー
		throw new Error("NOTIFY_SECRET が設定されていません");
	}

	const authHeader = req.headers.authorization;
	const token = authHeader?.startsWith("Bearer ")
		? authHeader.slice(7)
		: undefined;

	if (token !== secret) {
		throw new UnauthorizedError("Invalid or missing token");
	}

	next();
};
