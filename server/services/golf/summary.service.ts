import { between, sql } from "drizzle-orm";
import {
	clubs,
	courses,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import type { GolfSummary, RoundScoreInfo } from "../../../types/golf.js";
/**
 * [サマリー取得] ゴルフのサマリー情報を取得
 * @param startDate 取得開始日付
 * @param endDate 取得終了日付
 * @param db Drizzle ORMのDBインスタンス
 * @return ゴルフサマリー
 */
export const getGolfSummary = async (
	startDate: string,
	endDate: string,
	db: typeof import("../../db.js").db,
): Promise<GolfSummary> => {
	const targetRounds = await db
		.select()
		.from(rounds)
		.where(between(rounds.played_at, new Date(startDate), new Date(endDate)));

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

	// 各ラウンドのスコア合計を取得（スコアが登録されているラウンドのみ）
	const scoresByRound = await db
		.select({
			round_id: scores.round_id,
			total_strokes: sql<number>`sum(${scores.strokes})::int`,
			total_putters: sql<number>`sum(${scores.putters})::int`,
		})
		.from(scores)
		.where(sql`${scores.round_id} IN (${sql.join(roundIds, sql`, `)})`)
		.groupBy(scores.round_id);

	// スコアが登録されていないラウンドを除外
	if (scoresByRound.length === 0) {
		return {
			best: null,
			latest: null,
			average_strokes: null,
			average_putters: null,
			round_count: 0,
		};
	}

	// ラウンドごとのコース情報を取得
	const roundCourseData = await db
		.select({
			round_id: roundCourses.round_id,
			course_id: roundCourses.course_id,
			order: roundCourses.order,
		})
		.from(roundCourses)
		.where(sql`${roundCourses.round_id} IN (${sql.join(roundIds, sql`, `)})`);

	// コース情報を取得
	const courseIds = [...new Set(roundCourseData.map((rc) => rc.course_id))];
	let courseData: { id: number; name: string; club_id: number }[] = [];
	if (courseIds.length > 0) {
		courseData = await db
			.select({ id: courses.id, name: courses.name, club_id: courses.club_id })
			.from(courses)
			.where(sql`${courses.id} IN (${sql.join(courseIds, sql`, `)})`);
	}

	// ゴルフ場情報を取得
	const clubIds = [...new Set(courseData.map((c) => c.club_id))];
	let clubData: { id: number; name: string }[] = [];
	if (clubIds.length > 0) {
		clubData = await db
			.select({ id: clubs.id, name: clubs.name })
			.from(clubs)
			.where(sql`${clubs.id} IN (${sql.join(clubIds, sql`, `)})`);
	}

	// ラウンドごとの詳細情報を構築
	const roundScoreInfos: RoundScoreInfo[] = scoresByRound.map((rs) => {
		const round = targetRounds.find((r) => r.id === rs.round_id);
		const roundCourseIds = roundCourseData
			.filter((rc) => rc.round_id === rs.round_id)
			.sort((a, b) => a.order - b.order)
			.map((rc) => rc.course_id);

		const courseNames = roundCourseIds
			.map((cid) => courseData.find((c) => c.id === cid)?.name || "Unknown")
			.join(", ");

		// コースからゴルフ場を取得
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

	// ベストスコアを検索（strokes最小）
	const best = roundScoreInfos.reduce((prev, curr) =>
		curr.total_strokes < prev.total_strokes ? curr : prev,
	);

	// 直近スコアを検索（played_at最大）
	const latest = roundScoreInfos.reduce((prev, curr) =>
		curr.played_at > prev.played_at ? curr : prev,
	);

	// 平均を計算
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
