import type { Courses } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CoursesRepository } from "../../repositories/golf/courses.repository.js";

/** [一覧取得] 全コースを取得 */
export const getCourses = async (
	repo: CoursesRepository,
): Promise<Courses[]> => {
	return repo.findAll();
};

/** [個別取得] IDでコースを取得 */
export const getCourseById = async (
	id: number,
	repo: CoursesRepository,
): Promise<Courses> => {
	const course = await repo.findById(id);
	if (!course) {
		throw new NotFoundError(`Course with ID ${id} not found.`);
	}
	return course;
};

/** [新規作成] コースを新規作成（デフォルトホール同時作成） */
export const createCourse = async (
	newCourse: Omit<Courses, "id" | "created_at" | "updated_at">,
	repo: CoursesRepository,
): Promise<Courses> => {
	return repo.create(newCourse);
};

/** [更新] コースを更新 */
export const updateCourse = async (
	id: number,
	newCourse: Omit<Courses, "id" | "created_at" | "updated_at">,
	repo: CoursesRepository,
): Promise<Courses> => {
	const updated = await repo.update(id, newCourse);
	if (!updated) {
		throw new NotFoundError(`Course with ID ${id} not found.`);
	}
	return updated;
};

/** [削除] コースを削除 */
export const deleteCourse = async (
	id: number,
	repo: CoursesRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Course with ID ${id} not found.`);
	}
};
