import { NextFunction, Request, Response } from "express";
import { BadRequestError } from "../errors/BadRequestError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { InternalServerError } from "../errors/InternalServerError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import logger from "../logger.js";

/**
 * エラーハンドリングミドルウェア
 */
export const errorHandler = (
	error: Error,
	req: Request,
	res: Response,
	_next: NextFunction,
) => {
	const context = { method: req.method, url: req.originalUrl };

	switch (true) {
		case error instanceof BadRequestError:
			logger.warn(error.message, context);
			return res.status(400).json({ error: error.message });
		case error instanceof UnauthorizedError:
			logger.warn(error.message, context);
			return res.status(401).json({ error: error.message });
		case error instanceof ForbiddenError:
			logger.warn(error.message, context);
			return res.status(403).json({ error: error.message });
		case error instanceof NotFoundError:
			logger.warn(error.message, context);
			return res.status(404).json({ error: error.message });
		case error instanceof InternalServerError:
			logger.error(error.message, { ...context, stack: error.stack });
			return res.status(500).json({ error: error.message });
	}

	// 予期しないエラーはスタックトレース付きで記録
	logger.error("Unexpected error", {
		...context,
		stack: error.stack,
		message: error.message,
	});
	return res.status(500).json({ error: "Internal Server Error" });
};
