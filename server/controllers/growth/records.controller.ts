import type { Request, Response } from "express";
import { recordContentSchema } from "../../../validations/growth/records.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as recordsService from "../../services/growth/records.service.js";

export const getRecordsController = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const result = await recordsService.getRecords(db);
	res.status(200).json(result);
};

export const getRecordByIdController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const result = await recordsService.getRecordById(params.data.id, db);
	res.status(200).json(result);
};

export const createRecordController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = recordContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid record data");
	}
	const result = await recordsService.createRecord(body.data, db);
	res.status(201).json(result);
};

export const updateRecordController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = recordContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid record data");
	}
	const result = await recordsService.updateRecord(
		params.data.id,
		body.data,
		db,
	);
	res.status(200).json(result);
};

export const deleteRecordController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await recordsService.deleteRecord(params.data.id, db);
	res.status(204).send();
};
