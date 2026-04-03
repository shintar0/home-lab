import { and, eq } from "drizzle-orm";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import type {
	RoundBulkCreateResult,
	RoundBulkUpdateResult,
} from "../../../types/golf.js";
import type {
	RoundBulkCreateInput,
	RoundBulkUpdateInput,
} from "../../../validations/golf/round-bulk.js";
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
	db: typeof import("../../db.js").db,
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

			// Parとヤードの更新がある場合
			if (courseInput.pars && courseInput.pars.length > 0) {
				for (const parUpdate of courseInput.pars) {
					await db
						.update(holes)
						.set({
							par: parUpdate.par,
							yards: parUpdate.yards ?? null,
							updated_at: new Date(),
						})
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
				yards: h.yards ?? null,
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
			tee_shot_club: s.tee_shot_club ?? null,
			tee_shot_direction: s.tee_shot_direction ?? null,
			tee_shot_result: s.tee_shot_result ?? null,
			ob: s.ob ?? null,
			bunker: s.bunker ?? null,
			penalty: s.penalty ?? null,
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

/**
 * [一括更新] ラウンド情報をまるごと更新する
 * - ゴルフ場・コースの指定は登録時と同じ形式で受け取り再構成する
 * - 既存の紐付けやスコアは一度削除して差し替える
 */
export const updateRoundBulk = async (
	id: number,
	input: RoundBulkUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<RoundBulkUpdateResult> => {
	const existingRound = await db
		.select({ id: rounds.id })
		.from(rounds)
		.where(eq(rounds.id, id))
		.limit(1);
	if (!existingRound[0]) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	// 1. ゴルフ場の処理
	let clubId: number;
	if (input.club.type === "existing") {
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

			if (courseInput.pars && courseInput.pars.length > 0) {
				for (const parUpdate of courseInput.pars) {
					await db
						.update(holes)
						.set({
							par: parUpdate.par,
							yards: parUpdate.yards ?? null,
							updated_at: new Date(),
						})
						.where(
							and(
								eq(holes.course_id, courseInput.course_id),
								eq(holes.hole_number, parUpdate.hole_number),
							),
						);
				}
			}
		} else {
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

			const holeValues = courseInput.holes.map((h) => ({
				course_id: newCourseId,
				hole_number: h.hole_number,
				par: h.par,
			}));
			await db.insert(holes).values(holeValues);
		}
	}

	// 3. ラウンド情報を更新
	const updatedRound = await db
		.update(rounds)
		.set({ played_at: input.played_at, updated_at: new Date() })
		.where(eq(rounds.id, id))
		.returning();

	// 4. 紐付けを入れ替え
	await db.delete(roundCourses).where(eq(roundCourses.round_id, id));
	const roundCourseValues = courseIds.map((courseId, index) => ({
		round_id: id,
		course_id: courseId,
		order: index + 1,
	}));
	if (roundCourseValues.length > 0) {
		await db.insert(roundCourses).values(roundCourseValues);
	}

	// 5. スコアを入れ替え
	await db.delete(scores).where(eq(scores.round_id, id));
	const scoreIds: number[] = [];
	if (input.scores && input.scores.length > 0) {
		const scoreValues = input.scores.map((s) => ({
			round_id: id,
			hole_id: s.hole_id,
			strokes: s.strokes,
			putters: s.putters,
			tee_shot_club: s.tee_shot_club ?? null,
			tee_shot_direction: s.tee_shot_direction ?? null,
			tee_shot_result: s.tee_shot_result ?? null,
			ob: s.ob ?? null,
			bunker: s.bunker ?? null,
			penalty: s.penalty ?? null,
		}));
		const insertedScores = await db
			.insert(scores)
			.values(scoreValues)
			.returning();
		scoreIds.push(...insertedScores.map((s) => s.id));
	}

	return {
		round_id: id,
		played_at: updatedRound[0].played_at,
		club_id: clubId,
		course_ids: courseIds,
		score_ids: scoreIds,
	};
};

/**
 * [一括削除] ラウンドと紐付くデータを削除する
 * - スコアとコース紐付けを先に消してからラウンドを削除する
 */
export const deleteRoundBulk = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const existingRound = await db
		.select({ id: rounds.id })
		.from(rounds)
		.where(eq(rounds.id, id))
		.limit(1);
	if (!existingRound[0]) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	await db.delete(scores).where(eq(scores.round_id, id));
	await db.delete(roundCourses).where(eq(roundCourses.round_id, id));
	await db.delete(rounds).where(eq(rounds.id, id));
};
