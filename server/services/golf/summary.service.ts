import type { GolfSummary, RoundScoreInfo } from "../../../types/golf.js";
import type { SummaryRepository } from "../../repositories/golf/summary.repository.js";

/**
 * [サマリー取得] ゴルフのサマリー情報を取得
 */
export const getGolfSummary = async (
	startDate: string,
	endDate: string,
	repo: SummaryRepository,
): Promise<GolfSummary> => {
	const targetRounds = await repo.findRoundsBetween(
		new Date(startDate),
		new Date(endDate),
	);

	if (targetRounds.length === 0) {
		return {
			best: null,
			latest: null,
			average_strokes: null,
			average_putters: null,
			round_count: 0,
		};
	}

	const roundIds = targetRounds.map((r) => r.id);

	const scoresByRound = await repo.findScoreSumsByRoundIds(roundIds);

	if (scoresByRound.length === 0) {
		return {
			best: null,
			latest: null,
			average_strokes: null,
			average_putters: null,
			round_count: 0,
		};
	}

	const roundCourseData = await repo.findRoundCoursesByRoundIds(roundIds);

	const courseIds = [...new Set(roundCourseData.map((rc) => rc.course_id))];
	const courseData = await repo.findCoursesByIds(courseIds);

	const clubIds = [...new Set(courseData.map((c) => c.club_id))];
	const clubData = await repo.findClubsByIds(clubIds);

	const roundScoreInfos: RoundScoreInfo[] = scoresByRound.map((rs) => {
		const round = targetRounds.find((r) => r.id === rs.round_id);
		const roundCourseIds = roundCourseData
			.filter((rc) => rc.round_id === rs.round_id)
			.sort((a, b) => a.order - b.order)
			.map((rc) => rc.course_id);

		const courseNames = roundCourseIds
			.map((cid) => courseData.find((c) => c.id === cid)?.name || "Unknown")
			.join(", ");

		const firstCourseId = roundCourseIds[0];
		const firstCourse = courseData.find((c) => c.id === firstCourseId);
		const clubName =
			clubData.find((cl) => cl.id === firstCourse?.club_id)?.name || "Unknown";

		return {
			round_id: rs.round_id,
			played_at: round?.played_at || new Date(),
			club_name: clubName,
			course_names: courseNames,
			total_strokes: rs.total_strokes,
			total_putters: rs.total_putters,
		};
	});

	const best = roundScoreInfos.reduce((prev, curr) =>
		curr.total_strokes < prev.total_strokes ? curr : prev,
	);

	const latest = roundScoreInfos.reduce((prev, curr) =>
		curr.played_at > prev.played_at ? curr : prev,
	);

	const totalStrokes = roundScoreInfos.reduce(
		(sum, r) => sum + r.total_strokes,
		0,
	);
	const totalPutters = roundScoreInfos.reduce(
		(sum, r) => sum + r.total_putters,
		0,
	);
	const roundCount = roundScoreInfos.length;

	return {
		best: {
			round_id: best.round_id,
			played_at: best.played_at,
			club_name: best.club_name,
			course_names: best.course_names,
			total_strokes: best.total_strokes,
			total_putters: best.total_putters,
		},
		latest: {
			round_id: latest.round_id,
			played_at: latest.played_at,
			club_name: latest.club_name,
			course_names: latest.course_names,
			total_strokes: latest.total_strokes,
			total_putters: latest.total_putters,
		},
		average_strokes: Math.round((totalStrokes / roundCount) * 10) / 10,
		average_putters: Math.round((totalPutters / roundCount) * 10) / 10,
		round_count: roundCount,
	};
};
