import type { RoundDetail, RoundWithCourses } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { RoundsRepository } from "../../repositories/golf/rounds.repository.js";

/** [一覧取得] 全ラウンドを取得（コース情報・スコア合計含む） */
export const getRounds = async (
	repo: RoundsRepository,
): Promise<RoundWithCourses[]> => {
	const allRounds = await repo.findAll();
	const allRoundCourses = await repo.findAllRoundCourses();

	const roundIds = allRounds.map((r) => r.id);
	const scoreSums = await repo.findScoreSumsByRoundIds(roundIds);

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

/** [個別取得] IDでラウンドを取得（コース・スコア・同伴者情報含む） */
export const getRoundById = async (
	id: number,
	repo: RoundsRepository,
): Promise<RoundDetail> => {
	const round = await repo.findById(id);
	if (!round) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	const courseInfos = await repo.findCourseInfosByRoundId(id);
	const companionList = await repo.findCompanionsByRoundId(id);

	if (courseInfos.length === 0) {
		return {
			id: round.id,
			played_at: round.played_at,
			club: { id: 0, name: "Unknown" },
			companions: companionList,
			courses: [],
		};
	}

	const scoreInfos = await repo.findScoreInfosByRoundId(id);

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

/** [新規作成] ラウンドを新規作成（コース情報含む） */
export const createRound = async (
	newRound: { played_at: Date; course_ids: number[] },
	repo: RoundsRepository,
): Promise<RoundWithCourses> => {
	const createdRound = await repo.create({ played_at: newRound.played_at });

	const roundCourseValues = newRound.course_ids.map((courseId, index) => ({
		round_id: createdRound.id,
		course_id: courseId,
		order: index + 1,
	}));
	await repo.createRoundCourses(roundCourseValues);

	return {
		...createdRound,
		course_ids: newRound.course_ids,
		total_score: null,
		total_putters: null,
	};
};

/** [更新] ラウンドを更新（コース情報含む） */
export const updateRound = async (
	id: number,
	newRound: { played_at: Date; course_ids: number[] },
	repo: RoundsRepository,
): Promise<RoundWithCourses> => {
	const updatedRound = await repo.update(id, { played_at: newRound.played_at });
	if (!updatedRound) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}

	await repo.deleteRoundCoursesByRoundId(id);
	const roundCourseValues = newRound.course_ids.map((courseId, index) => ({
		round_id: id,
		course_id: courseId,
		order: index + 1,
	}));
	await repo.createRoundCourses(roundCourseValues);

	return {
		...updatedRound,
		course_ids: newRound.course_ids,
		total_score: null,
		total_putters: null,
	};
};

/** [削除] ラウンドを削除（関連するroundCoursesも削除） */
export const deleteRound = async (
	id: number,
	repo: RoundsRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Round with ID ${id} not found.`);
	}
};
