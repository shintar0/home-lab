import { desc, eq, sql } from "drizzle-orm";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import type { RoundDetail, RoundWithCourses } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import * as companionService from "./companion.service.js";

/**
 * [一覧取得] 全ラウンドを取得（コース情報含む）
 * @param db Drizzle ORMのDBインスタンス
 * @return 全ラウンドの配列（コース情報含む）
 */
export const getRounds = async (
	db: typeof import("../../db.js").db,
): Promise<RoundWithCourses[]> => {
	// プレー日の降順（新しいラウンドを先頭に表示）
	const allRounds = await db
		.select()
		.from(rounds)
		.orderBy(desc(rounds.played_at));
	const allRoundCourses = await db.select().from(roundCourses);

	// ラウンドごとの合計打数・合計パット数を集計
	const scoreSums = await db
		.select({
			round_id: scores.round_id,
			total_score: sql<number>`CAST(sum(${scores.strokes}) AS INTEGER)`,
			total_putters: sql<number>`CAST(sum(${scores.putters}) AS INTEGER)`,
		})
		.from(scores)
		.groupBy(scores.round_id);

	return allRounds.map((round) => {
		const relatedCourses = allRoundCourses
			.filter((rc) => rc.round_id === round.id)
			.sort((a, b) => a.order - b.order)
			.map((rc) => rc.course_id);
		const scoreSum = scoreSums.find((s) => s.round_id === round.id);
		return {
			...round,
			course_ids: relatedCourses,
			total_score: scoreSum?.total_score ?? null,
			total_putters: scoreSum?.total_putters ?? null,
		};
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
	db: typeof import("../../db.js").db,
): Promise<RoundDetail> => {
	const result = await db
		.select()
		.from(rounds)
		.where(eq(rounds.id, id))
		.limit(1);
	const round = result[0];
	if (!round) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	const courseInfos = await db
		.select({
			course_id: roundCourses.course_id,
			course_name: courses.name,
			club_id: courses.club_id,
			club_name: clubs.name,
		})
		.from(roundCourses)
		.innerJoin(courses, eq(roundCourses.course_id, courses.id))
		.innerJoin(clubs, eq(courses.club_id, clubs.id))
		.where(eq(roundCourses.round_id, id))
		.orderBy(roundCourses.order);

	// 同伴者情報を取得
	const companionList = await companionService.getCompanionsByRoundId(id, db);

	if (courseInfos.length === 0) {
		return {
			id: round.id,
			played_at: round.played_at,
			club: {
				id: 0,
				name: "Unknown",
			},
			companions: companionList,
			courses: [],
		};
	}

	// 関連するスコア情報を取得
	const scoreInfos = await db
		.select({
			hole_id: holes.id,
			hole_number: holes.hole_number,
			par: holes.par,
			yards: holes.yards,
			strokes: scores.strokes,
			putters: scores.putters,
			tee_shot_club: scores.tee_shot_club,
			tee_shot_direction: scores.tee_shot_direction,
			tee_shot_result: scores.tee_shot_result,
			ob: scores.ob,
			bunker: scores.bunker,
			penalty: scores.penalty,
			course_id: holes.course_id,
		})
		.from(scores)
		.innerJoin(holes, eq(scores.hole_id, holes.id))
		.where(eq(scores.round_id, id));

	const coursesData = courseInfos.map((c) => {
		const courseScores = scoreInfos
			.filter((s) => s.course_id === c.course_id)
			.map((s) => ({
				id: s.hole_id,
				hole_number: s.hole_number,
				par: s.par,
				yards: s.yards,
				strokes: s.strokes,
				putters: s.putters,
				tee_shot_club: s.tee_shot_club,
				tee_shot_direction: s.tee_shot_direction,
				tee_shot_result: s.tee_shot_result,
				ob: s.ob,
				bunker: s.bunker,
				penalty: s.penalty,
			}))
			.sort((a, b) => a.hole_number - b.hole_number);

		return {
			id: c.course_id,
			name: c.course_name,
			holes: courseScores,
		};
	});

	return {
		id: round.id,
		played_at: round.played_at,
		club: {
			id: courseInfos[0].club_id,
			name: courseInfos[0].club_name,
		},
		companions: companionList,
		courses: coursesData,
	};
};

/**
 * [新規作成] ラウンドを新規作成（コース情報含む）
 * @param newRound 新規作成するラウンドデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたラウンド（コース情報含む）
 */
export const createRound = async (
	newRound: { played_at: Date; course_ids: number[] },
	db: typeof import("../../db.js").db,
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

	return {
		...createdRound,
		course_ids: newRound.course_ids,
		total_score: null,
		total_putters: null,
	};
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
	db: typeof import("../../db.js").db,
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

	return {
		...updatedRound,
		course_ids: newRound.course_ids,
		total_score: null,
		total_putters: null,
	};
};

/**
 * [削除] ラウンドを削除（関連するroundCoursesも削除）
 * @param id ラウンドID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ラウンドが見つからない場合
 */
export const deleteRound = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	// まず関連するroundCoursesを削除
	await db.delete(roundCourses).where(eq(roundCourses.round_id, id));

	// ラウンドを削除
	const result = await db.delete(rounds).where(eq(rounds.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}
};
