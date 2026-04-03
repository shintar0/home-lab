import { eq } from "drizzle-orm";
import { courses, holes } from "../../../db/schema/golf.js";
import type { Courses } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全コースを取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全コースの配列
 */
export const getCourses = async (
	db: typeof import("../../db.js").db,
): Promise<Courses[]> => {
	return await db.select().from(courses);
};

/**
 * [個別取得] IDでコースを取得
 * @param id コースID
 * @param db Drizzle ORMのDBインスタンス
 * @return コース
 * @throws {NotFoundError} コースが見つからない場合
 */
export const getCourseById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Courses> => {
	const result = await db
		.select()
		.from(courses)
		.where(eq(courses.id, id))
		.limit(1);
	const course = result[0];
	if (!course) {
		throw new NotFoundError(`Course with ID ${id} not found.`);
	}
	return course;
};

/**
 * [新規作成] コースを新規作成
 * @param newCourse 新規作成するコースデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたコース
 */
export const createCourse = async (
	newCourse: Omit<Courses, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Courses> => {
	// コースの作成と同時に、デフォルトのホール情報も作成する
	return await db.transaction(async (tx) => {
		const result = await tx.insert(courses).values(newCourse).returning();
		const course = result[0];

		const holeCount = newCourse.hole_count || 9;
		const newHoles = [];
		for (let i = 1; i <= holeCount; i++) {
			newHoles.push({
				course_id: course.id,
				hole_number: i,
				par: 4, // デフォルトPar
			});
		}

		// holesテーブルへの挿入
		if (newHoles.length > 0) {
			await tx.insert(holes).values(newHoles);
		}

		return course;
	});
};

/**
 * [更新] コースを更新
 * @param id コースID
 * @param newCourse 更新するコースデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたコース
 */
export const updateCourse = async (
	id: number,
	newCourse: Omit<Courses, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Courses> => {
	const result = await db
		.update(courses)
		.set({
			club_id: newCourse.club_id,
			name: newCourse.name,
			hole_count: newCourse.hole_count,
			updated_at: new Date(),
		})
		.where(eq(courses.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Course with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] コースを削除
 * @param id コースID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} コースが見つからない場合
 */
export const deleteCourse = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(courses).where(eq(courses.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Course with ID ${id} not found.`);
	}
};
