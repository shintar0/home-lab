import { and, eq } from "drizzle-orm";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import type { RoundBulkCreateResult } from "../../../types/golf.js";
import type { RoundBulkCreateInput } from "../../../validations/golf/round-bulk.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一括登録] ラウンド情報を一括で登録
 * - 新規ゴルフ場の場合は作成
 * - 新規コースの場合は作成（ホール情報含む）
 * - ラウンドとコースの紐付けを作成
 * - スコア情報がある場合は登録
 *
 * @param input 一括登録するデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたラウンド情報
 */
export const createRoundBulk = async (
	input: RoundBulkCreateInput,
	db: typeof import("../../db").db,
): Promise<RoundBulkCreateResult> => {
	// 1. ゴルフ場の処理
	let clubId: number;
	if (input.club.type === "existing") {
		// 既存のゴルフ場を使用
		const existing = await db
			.select()
			.from(clubs)
			.where(eq(clubs.id, input.club.club_id))
			.limit(1);
		if (!existing[0]) {
			throw new NotFoundError(`Club with ID ${input.club.club_id} not found.`);
		}
		clubId = input.club.club_id;
	} else {
		// 新規ゴルフ場を作成
		const newClub = await db
			.insert(clubs)
			.values({
				name: input.club.name,
				address: input.club.address,
				latitude: input.club.latitude,
				longitude: input.club.longitude,
			})
			.returning();
		clubId = newClub[0].id;
	}

	// 2. コースの処理
	const courseIds: number[] = [];
	for (const courseInput of input.courses) {
		if (courseInput.type === "existing") {
			// 既存のコースを使用
			const existing = await db
				.select()
				.from(courses)
				.where(eq(courses.id, courseInput.course_id))
				.limit(1);
			if (!existing[0]) {
				throw new NotFoundError(
					`Course with ID ${courseInput.course_id} not found.`,
				);
			}
			courseIds.push(courseInput.course_id);

			// Parの更新がある場合
			if (courseInput.pars && courseInput.pars.length > 0) {
				for (const parUpdate of courseInput.pars) {
					await db
						.update(holes)
						.set({ par: parUpdate.par, updated_at: new Date() })
						.where(
							and(
								eq(holes.course_id, courseInput.course_id),
								eq(holes.hole_number, parUpdate.hole_number),
							),
						);
				}
			}
		} else {
			// 新規コースを作成
			const newCourse = await db
				.insert(courses)
				.values({
					club_id: clubId,
					name: courseInput.name,
					hole_count: courseInput.hole_count,
				})
				.returning();
			const newCourseId = newCourse[0].id;
			courseIds.push(newCourseId);

			// ホールを作成
			const holeValues = courseInput.holes.map((h) => ({
				course_id: newCourseId,
				hole_number: h.hole_number,
				par: h.par,
			}));
			await db.insert(holes).values(holeValues);
		}
	}

	// 3. ラウンドを作成
	const newRound = await db
		.insert(rounds)
		.values({ played_at: input.played_at })
		.returning();
	const roundId = newRound[0].id;

	// 4. ラウンドとコースの紐付けを作成
	const roundCourseValues = courseIds.map((courseId, index) => ({
		round_id: roundId,
		course_id: courseId,
		order: index + 1,
	}));
	await db.insert(roundCourses).values(roundCourseValues);

	// 5. スコアを登録（ある場合のみ）
	const scoreIds: number[] = [];
	if (input.scores && input.scores.length > 0) {
		const scoreValues = input.scores.map((s) => ({
			round_id: roundId,
			hole_id: s.hole_id,
			strokes: s.strokes,
			putters: s.putters,
		}));
		const insertedScores = await db
			.insert(scores)
			.values(scoreValues)
			.returning();
		scoreIds.push(...insertedScores.map((s) => s.id));
	}

	return {
		round_id: roundId,
		played_at: input.played_at,
		club_id: clubId,
		course_ids: courseIds,
		score_ids: scoreIds,
	};
};
