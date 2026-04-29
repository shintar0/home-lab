import type { Request, Response } from "express";
import {
	subjectFilterCreateBodySchema,
	subjectFilterUpdateBodySchema,
} from "../../../validations/mail/subjectFilter.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createSubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";
import * as subjectFilterService from "../../services/mail/subjectFilter.service.js";

/**
 * GET /api/mail/subject-filter - 件名フィルター一覧を取得
 */
export const getAllSubjectFilters = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createSubjectFilterRepository(db);
	const result = await subjectFilterService.getSubjectFilters(repo);
	res.json(result);
};

/**
 * POST /api/mail/subject-filter - 件名フィルターにキーワードを追加
 * @throws {BadRequestError} 無効なリクエストボディの場合
 */
export const createSubjectFilter = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = subjectFilterCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid request body");
	}
	const repo = createSubjectFilterRepository(db);
	const result = await subjectFilterService.insertSubjectFilter(
		repo,
		body.data,
	);
	res.status(201).json(result);
};

/**
 * PUT /api/mail/subject-filter/:id - 件名フィルターのエントリを更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const updateSubjectFilter = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = subjectFilterUpdateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid request body");
	}
	const repo = createSubjectFilterRepository(db);
	const result = await subjectFilterService.updateSubjectFilter(
		repo,
		params.data.id,
		body.data,
	);
	res.json(result);
};

/**
 * DELETE /api/mail/subject-filter/:id - 件名フィルターからエントリを削除
 * @throws {BadRequestError} 無効なIDの場合
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const deleteSubjectFilter = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createSubjectFilterRepository(db);
	await subjectFilterService.deleteSubjectFilter(repo, params.data.id);
	res.status(204).send();
};
