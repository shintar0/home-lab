import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { courseContentSchema } from "../../../validations/golf.courses.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as coursesService from "../../services/golf/courses.service.js";

/**
 * GET /api/golf/courses - 全コースを取得
 */
export const getAllCourses = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const courses = await coursesService.getCourses(db);
	res.json(courses);
};

/**
 * GET /api/golf/courses/:id - 指定IDのコースを取得
 */
export const getCourseById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const course = await coursesService.getCourseById(params.data.id, db);
	res.json(course);
};

/**
 * POST /api/golf/courses - 新しいコースを作成
 */
export const createCourse = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = courseContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid course data");
	}
	const createdCourse = await coursesService.createCourse(body.data, db);
	res.status(201).json(createdCourse);
};

/**
 * PUT /api/golf/courses/:id - 指定IDのコースを更新
 */
export const updateCourse = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = courseContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid course data");
	}
	const updatedCourse = await coursesService.updateCourse(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedCourse);
};

/**
 * DELETE /api/golf/courses/:id - 指定IDのコースを削除
 */
export const deleteCourse = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await coursesService.deleteCourse(params.data.id, db);
	res.status(204).send();
};
