import { Request, Response, NextFunction } from "express";
import { NotFoundError } from "../errors/NotFoundError.js";
import { InternalServerError } from "../errors/InternalServerError.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";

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
