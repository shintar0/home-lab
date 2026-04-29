import type { Request, Response } from "express";
import { courseContentSchema } from "../../../validations/golf/courses.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createCoursesRepository } from "../../repositories/golf/courses.repository.js";
import * as coursesService from "../../services/golf/courses.service.js";

/**
 * GET /api/golf/courses - 全コースを取得
 */
export const getAllCourses = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createCoursesRepository(db);
	const courses = await coursesService.getCourses(repo);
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
	const repo = createCoursesRepository(db);
	const course = await coursesService.getCourseById(params.data.id, repo);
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
	const repo = createCoursesRepository(db);
	const createdCourse = await coursesService.createCourse(body.data, repo);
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
	const repo = createCoursesRepository(db);
	const updatedCourse = await coursesService.updateCourse(
		params.data.id,
		body.data,
		repo,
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
	const repo = createCoursesRepository(db);
	await coursesService.deleteCourse(params.data.id, repo);
	res.status(204).send();
};
