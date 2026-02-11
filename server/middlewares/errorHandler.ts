import { NextFunction, Request, Response } from "express";
import { BadRequestError } from "../errors/BadRequestError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { InternalServerError } from "../errors/InternalServerError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";

/**
 * エラーハンドリングミドルウェア
 */
export const errorHandler = (
	error: Error,
	_req: Request,
	res: Response,
	_next: NextFunction,
) => {
	switch (true) {
		case error instanceof BadRequestError:
			return res.status(400).json({ error: error.message });
		case error instanceof UnauthorizedError:
			return res.status(401).json({ error: error.message });
		case error instanceof ForbiddenError:
			return res.status(403).json({ error: error.message });
		case error instanceof NotFoundError:
			return res.status(404).json({ error: error.message });
		case error instanceof InternalServerError:
			return res.status(500).json({ error: error.message });
	}
	// 予期しないエラー
	console.error(error);
	return res.status(500).json({ error: "Internal Server Error" });
};
