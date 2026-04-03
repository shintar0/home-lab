import { asc, eq, inArray } from "drizzle-orm";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import type {
	GolfAchievementCategory,
	GolfAchievementItem,
	GolfAchievements,
} from "../../../types/golf.js";
import {
	ACHIEVEMENT_CATEGORIES,
	type AchievementCategoryDefinition,
	type AchievementHoleRow,
	type RoundAchievementData,
} from "../../const/golf/achievement-categories.js";

export const getAchievements = async (
	db: typeof import("../../db.js").db,
): Promise<GolfAchievements> => {
	const categoriesState: {
		definition: AchievementCategoryDefinition;
		response: GolfAchievementCategory;
	}[] = ACHIEVEMENT_CATEGORIES.map((category) => ({
		definition: category,
		response: {
			id: category.id,
			label: category.label,
			hint: category.hint,
			items: category.items.map((item) => ({
				id: item.id,
				label: item.label,
				description: item.description,
				detail: null,
				achieved_at: null,
				round_id: null,
				club_name: null,
				course_names: null,
			})) as GolfAchievementItem[],
		},
	}));

	const roundsData = await db
		.select({ id: rounds.id, played_at: rounds.played_at })
		.from(rounds)
		.orderBy(asc(rounds.played_at));

	if (roundsData.length === 0) {
		return { categories: categoriesState.map((state) => state.response) };
	}

	const roundIds = roundsData.map((round) => round.id);

	const roundCourseRows = await db
		.select({
			round_id: roundCourses.round_id,
			course_id: roundCourses.course_id,
			order: roundCourses.order,
		})
		.from(roundCourses)
		.where(inArray(roundCourses.round_id, roundIds));

	const courseIds = [...new Set(roundCourseRows.map((row) => row.course_id))];
	const courseMap = new Map<
		number,
		{ id: number; name: string; club_id: number }
	>();
	if (courseIds.length > 0) {
		const courseRows = await db
			.select({ id: courses.id, name: courses.name, club_id: courses.club_id })
			.from(courses)
			.where(inArray(courses.id, courseIds));
		for (const courseRow of courseRows) {
			courseMap.set(courseRow.id, courseRow);
		}
	}

	const clubIds = [
		...new Set(Array.from(courseMap.values()).map((course) => course.club_id)),
	];
	const clubMap = new Map<number, { id: number; name: string }>();
	if (clubIds.length > 0) {
		const clubRows = await db
			.select({ id: clubs.id, name: clubs.name })
			.from(clubs)
			.where(inArray(clubs.id, clubIds));
		for (const clubRow of clubRows) {
			clubMap.set(clubRow.id, clubRow);
		}
	}

	const roundCourseMap = new Map<
		number,
		{ course_id: number; order: number }[]
	>();
	for (const row of roundCourseRows) {
		const bucket = roundCourseMap.get(row.round_id) ?? [];
		bucket.push({ course_id: row.course_id, order: row.order });
		roundCourseMap.set(row.round_id, bucket);
	}

	const scoreRows = await db
		.select({
			round_id: scores.round_id,
			strokes: scores.strokes,
			putters: scores.putters,
			par: holes.par,
			hole_number: holes.hole_number,
		})
		.from(scores)
		.innerJoin(holes, eq(scores.hole_id, holes.id))
		.where(inArray(scores.round_id, roundIds));

	const roundHolesMap = new Map<number, AchievementHoleRow[]>();
	for (const row of scoreRows) {
		const bucket = roundHolesMap.get(row.round_id) ?? [];
		bucket.push({
			round_id: row.round_id,
			strokes: row.strokes,
			putters: row.putters,
			par: row.par,
			hole_number: row.hole_number,
		});
		roundHolesMap.set(row.round_id, bucket);
	}

	const eligibleRounds = roundsData.filter((round) =>
		roundHolesMap.has(round.id),
	);

	for (const roundRow of eligibleRounds) {
		const holeRows = roundHolesMap.get(roundRow.id);
		if (!holeRows || holeRows.length === 0) continue;

		const totalStrokes = holeRows.reduce((sum, hole) => sum + hole.strokes, 0);
		let maxOverPar = -Infinity;
		let maxPutts = -Infinity;
		for (const hole of holeRows) {
			const diff = hole.strokes - hole.par;
			if (diff > maxOverPar) {
				maxOverPar = diff;
			}
			if (hole.putters > maxPutts) {
				maxPutts = hole.putters;
			}
		}

		const courseEntries = roundCourseMap.get(roundRow.id) ?? [];
		courseEntries.sort((a, b) => a.order - b.order);
		const courseNames = courseEntries
			.map((entry) => courseMap.get(entry.course_id)?.name)
			.filter((name): name is string => !!name)
			.join(" / ");
		const firstCourse = courseMap.get(courseEntries[0]?.course_id ?? -1);
		const clubName = firstCourse
			? (clubMap.get(firstCourse.club_id)?.name ?? null)
			: null;

		const roundInfo: RoundAchievementData = {
			id: roundRow.id,
			played_at: roundRow.played_at,
			total_strokes: totalStrokes,
			max_over_par: maxOverPar === -Infinity ? 0 : maxOverPar,
			max_putts: maxPutts === -Infinity ? 0 : maxPutts,
			holes: holeRows,
			club_name: clubName,
			course_names: courseNames || null,
		};

		const shouldContinue = categoriesState.some((state) =>
			state.response.items.some((item) => !item.achieved_at),
		);
		if (!shouldContinue) {
			break;
		}

		for (const state of categoriesState) {
			const { definition, response } = state;
			response.items.forEach((item, index) => {
				if (item.achieved_at) return;
				const definitionItem = definition.items[index];
				const roundHit = definitionItem.checkRound?.(roundInfo);
				let holeMatch: AchievementHoleRow | undefined;
				if (!roundHit && definitionItem.checkHole) {
					holeMatch = roundInfo.holes.find((hole) =>
						definitionItem.checkHole?.(roundInfo, hole),
					);
				}
				const isHoleHit = !!holeMatch;
				if (!roundHit && !isHoleHit) return;
				item.detail = definitionItem.detailFormatter
					? definitionItem.detailFormatter({
							round: roundInfo,
							hole: holeMatch,
						})
					: item.detail;
				item.achieved_at = roundInfo.played_at.toISOString();
				item.round_id = roundInfo.id;
				item.club_name = roundInfo.club_name;
				item.course_names = roundInfo.course_names;
			});
		}
	}

	return { categories: categoriesState.map((state) => state.response) };
};
