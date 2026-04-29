import type {
	RoundBulkCreateResult,
	RoundBulkUpdateResult,
} from "../../../types/golf.js";
import type {
	RoundBulkCreateInput,
	RoundBulkUpdateInput,
} from "../../../validations/golf/round-bulk.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { RoundBulkRepository } from "../../repositories/golf/roundBulk.repository.js";

/**
 * [一括登録] ラウンド情報を一括で登録
 * - 新規ゴルフ場の場合は作成
 * - 新規コースの場合は作成（ホール情報含む）
 * - ラウンドとコースの紐付けを作成
 * - スコア情報がある場合は登録
 */
export const createRoundBulk = async (
	input: RoundBulkCreateInput,
	repo: RoundBulkRepository,
): Promise<RoundBulkCreateResult> => {
	// 1. ゴルフ場の処理
	let clubId: number;
	if (input.club.type === "existing") {
		const existing = await repo.findClubById(input.club.club_id);
		if (!existing) {
			throw new NotFoundError(`Club with ID ${input.club.club_id} not found.`);
		}
		clubId = input.club.club_id;
	} else {
		const newClub = await repo.createClub({
			name: input.club.name,
			address: input.club.address,
			latitude: input.club.latitude,
			longitude: input.club.longitude,
		});
		clubId = newClub.id;
	}

	// 2. コースの処理
	const courseIds: number[] = [];
	for (const courseInput of input.courses) {
		if (courseInput.type === "existing") {
			const existing = await repo.findCourseById(courseInput.course_id);
			if (!existing) {
				throw new NotFoundError(
					`Course with ID ${courseInput.course_id} not found.`,
				);
			}
			courseIds.push(courseInput.course_id);

			if (courseInput.pars && courseInput.pars.length > 0) {
				for (const parUpdate of courseInput.pars) {
					await repo.updateHoleParByNumber({
						courseId: courseInput.course_id,
						holeNumber: parUpdate.hole_number,
						par: parUpdate.par,
						yards: parUpdate.yards ?? null,
					});
				}
			}
		} else {
			const newCourse = await repo.createCourse({
				club_id: clubId,
				name: courseInput.name,
				hole_count: courseInput.hole_count,
			});
			courseIds.push(newCourse.id);

			const holeValues = courseInput.holes.map((h) => ({
				course_id: newCourse.id,
				hole_number: h.hole_number,
				par: h.par,
				yards: h.yards ?? null,
			}));
			await repo.createHoles(holeValues);
		}
	}

	// 3. ラウンドを作成
	const newRound = await repo.createRound(input.played_at);
	const roundId = newRound.id;

	// 4. ラウンドとコースの紐付けを作成
	const roundCourseValues = courseIds.map((courseId, index) => ({
		round_id: roundId,
		course_id: courseId,
		order: index + 1,
	}));
	await repo.createRoundCourses(roundCourseValues);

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
		const insertedScores = await repo.createScores(scoreValues);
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
 * - 既存の紐付けやスコアは一度削除して差し替える
 */
export const updateRoundBulk = async (
	id: number,
	input: RoundBulkUpdateInput,
	repo: RoundBulkRepository,
): Promise<RoundBulkUpdateResult> => {
	const existingRound = await repo.findRoundById(id);
	if (!existingRound) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	// 1. ゴルフ場の処理
	let clubId: number;
	if (input.club.type === "existing") {
		const existing = await repo.findClubById(input.club.club_id);
		if (!existing) {
			throw new NotFoundError(`Club with ID ${input.club.club_id} not found.`);
		}
		clubId = input.club.club_id;
	} else {
		const newClub = await repo.createClub({
			name: input.club.name,
			address: input.club.address,
			latitude: input.club.latitude,
			longitude: input.club.longitude,
		});
		clubId = newClub.id;
	}

	// 2. コースの処理
	const courseIds: number[] = [];
	for (const courseInput of input.courses) {
		if (courseInput.type === "existing") {
			const existing = await repo.findCourseById(courseInput.course_id);
			if (!existing) {
				throw new NotFoundError(
					`Course with ID ${courseInput.course_id} not found.`,
				);
			}
			courseIds.push(courseInput.course_id);

			if (courseInput.pars && courseInput.pars.length > 0) {
				for (const parUpdate of courseInput.pars) {
					await repo.updateHoleParByNumber({
						courseId: courseInput.course_id,
						holeNumber: parUpdate.hole_number,
						par: parUpdate.par,
						yards: parUpdate.yards ?? null,
					});
				}
			}
		} else {
			const newCourse = await repo.createCourse({
				club_id: clubId,
				name: courseInput.name,
				hole_count: courseInput.hole_count,
			});
			courseIds.push(newCourse.id);

			const holeValues = courseInput.holes.map((h) => ({
				course_id: newCourse.id,
				hole_number: h.hole_number,
				par: h.par,
				yards: h.yards ?? null,
			}));
			await repo.createHoles(holeValues);
		}
	}

	// 3. ラウンド情報を更新
	const updatedRound = await repo.updateRound(id, input.played_at);

	// 4. 紐付けを入れ替え
	await repo.deleteRoundCoursesByRoundId(id);
	const roundCourseValues = courseIds.map((courseId, index) => ({
		round_id: id,
		course_id: courseId,
		order: index + 1,
	}));
	await repo.createRoundCourses(roundCourseValues);

	// 5. スコアを入れ替え
	await repo.deleteScoresByRoundId(id);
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
		const insertedScores = await repo.createScores(scoreValues);
		scoreIds.push(...insertedScores.map((s) => s.id));
	}

	return {
		round_id: id,
		played_at: updatedRound.played_at,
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
	repo: RoundBulkRepository,
): Promise<void> => {
	const existingRound = await repo.findRoundById(id);
	if (!existingRound) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	await repo.deleteScoresByRoundId(id);
	await repo.deleteRoundCoursesByRoundId(id);
	await repo.deleteRound(id);
};
