import { eq } from "drizzle-orm";
import { roundCourses, rounds } from "../../../db/schema/golf.js";
import type { RoundWithCourses } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全ラウンドを取得（コース情報含む）
 * @param db Drizzle ORMのDBインスタンス
 * @return 全ラウンドの配列（コース情報含む）
 */
export const getRounds = async (
	db: typeof import("../../db").db,
): Promise<RoundWithCourses[]> => {
	const allRounds = await db.select().from(rounds);
	const allRoundCourses = await db.select().from(roundCourses);

	return allRounds.map((round) => {
		const relatedCourses = allRoundCourses
			.filter((rc) => rc.round_id === round.id)
			.sort((a, b) => a.order - b.order)
			.map((rc) => rc.course_id);
		return { ...round, course_ids: relatedCourses };
	});
};

/**
 * [個別取得] IDでラウンドを取得（コース情報含む）
 * @param id ラウンドID
 * @param db Drizzle ORMのDBインスタンス
 * @return ラウンド（コース情報含む）
 * @throws {NotFoundError} ラウンドが見つからない場合
 */
export const getRoundById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<RoundWithCourses> => {
	const result = await db
		.select()
		.from(rounds)
		.where(eq(rounds.id, id))
		.limit(1);
	const round = result[0];
	if (!round) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	const relatedCourses = await db
		.select()
		.from(roundCourses)
		.where(eq(roundCourses.round_id, id));

	const courseIds = relatedCourses
		.sort((a, b) => a.order - b.order)
		.map((rc) => rc.course_id);

	return { ...round, course_ids: courseIds };
};

/**
 * [新規作成] ラウンドを新規作成（コース情報含む）
 * @param newRound 新規作成するラウンドデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたラウンド（コース情報含む）
 */
export const createRound = async (
	newRound: { played_at: Date; course_ids: number[] },
	db: typeof import("../../db").db,
): Promise<RoundWithCourses> => {
	const result = await db
		.insert(rounds)
		.values({ played_at: newRound.played_at })
		.returning();
	const createdRound = result[0];

	// roundCoursesを作成
	const roundCourseValues = newRound.course_ids.map((courseId, index) => ({
		round_id: createdRound.id,
		course_id: courseId,
		order: index + 1,
	}));

	if (roundCourseValues.length > 0) {
		await db.insert(roundCourses).values(roundCourseValues);
	}

	return { ...createdRound, course_ids: newRound.course_ids };
};

/**
 * [更新] ラウンドを更新（コース情報含む）
 * @param id ラウンドID
 * @param newRound 更新するラウンドデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたラウンド（コース情報含む）
 */
export const updateRound = async (
	id: number,
	newRound: { played_at: Date; course_ids: number[] },
	db: typeof import("../../db").db,
): Promise<RoundWithCourses> => {
	const result = await db
		.update(rounds)
		.set({
			played_at: newRound.played_at,
			updated_at: new Date(),
		})
		.where(eq(rounds.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}
	const updatedRound = result[0];

	// 既存のroundCoursesを削除して再作成
	await db.delete(roundCourses).where(eq(roundCourses.round_id, id));

	const roundCourseValues = newRound.course_ids.map((courseId, index) => ({
		round_id: id,
		course_id: courseId,
		order: index + 1,
	}));

	if (roundCourseValues.length > 0) {
		await db.insert(roundCourses).values(roundCourseValues);
	}

	return { ...updatedRound, course_ids: newRound.course_ids };
};

/**
 * [削除] ラウンドを削除（関連するroundCoursesも削除）
 * @param id ラウンドID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ラウンドが見つからない場合
 */
export const deleteRound = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	// まず関連するroundCoursesを削除
	await db.delete(roundCourses).where(eq(roundCourses.round_id, id));

	// ラウンドを削除
	const result = await db.delete(rounds).where(eq(rounds.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}
};
