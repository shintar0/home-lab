import type { Request, Response } from "express";
import { childContentSchema } from "../../../validations/growth/children.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createChildrenRepository } from "../../repositories/growth/children.repository.js";
import * as childrenService from "../../services/growth/children.service.js";

export const getChildrenController = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createChildrenRepository(db);
	const result = await childrenService.getChildren(repo);
	res.status(200).json(result);
};

export const getChildByIdController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createChildrenRepository(db);
	const result = await childrenService.getChildById(params.data.id, repo);
	res.status(200).json(result);
};

export const createChildController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = childContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid child data");
	}
	const repo = createChildrenRepository(db);
	const result = await childrenService.createChild(body.data, repo);
	res.status(201).json(result);
};

export const updateChildController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = childContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid child data");
	}
	const repo = createChildrenRepository(db);
	const result = await childrenService.updateChild(
		params.data.id,
		body.data,
		repo,
	);
	res.status(200).json(result);
};

export const deleteChildController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createChildrenRepository(db);
	await childrenService.deleteChild(params.data.id, repo);
	res.status(204).send();
};
