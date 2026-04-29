import { asc, eq, inArray } from "drizzle-orm";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";

type DbType = typeof import("../../db.js").db;

export type AchievementsRoundRow = { id: number; played_at: Date };

export type AchievementsRoundCourseRow = {
	round_id: number;
	course_id: number;
	order: number;
};

export type AchievementsCourseRow = {
	id: number;
	name: string;
	club_id: number;
};

export type AchievementsClubRow = {
	id: number;
	name: string;
};

export type AchievementsScoreRow = {
	round_id: number;
	strokes: number;
	putters: number;
	par: number;
	hole_number: number;
};

export interface AchievementsRepository {
	findAllRounds(): Promise<AchievementsRoundRow[]>;
	findRoundCoursesByRoundIds(
		roundIds: number[],
	): Promise<AchievementsRoundCourseRow[]>;
	findCoursesByIds(courseIds: number[]): Promise<AchievementsCourseRow[]>;
	findClubsByIds(clubIds: number[]): Promise<AchievementsClubRow[]>;
	findScoreRowsByRoundIds(roundIds: number[]): Promise<AchievementsScoreRow[]>;
}

export const createAchievementsRepository = (
	db: DbType,
): AchievementsRepository => ({
	findAllRounds: async () =>
		db
			.select({ id: rounds.id, played_at: rounds.played_at })
			.from(rounds)
			.orderBy(asc(rounds.played_at)),

	findRoundCoursesByRoundIds: async (roundIds) => {
		if (roundIds.length === 0) return [];
		return db
			.select({
				round_id: roundCourses.round_id,
				course_id: roundCourses.course_id,
				order: roundCourses.order,
			})
			.from(roundCourses)
			.where(inArray(roundCourses.round_id, roundIds));
	},

	findCoursesByIds: async (courseIds) => {
		if (courseIds.length === 0) return [];
		return db
			.select({ id: courses.id, name: courses.name, club_id: courses.club_id })
			.from(courses)
			.where(inArray(courses.id, courseIds));
	},

	findClubsByIds: async (clubIds) => {
		if (clubIds.length === 0) return [];
		return db
			.select({ id: clubs.id, name: clubs.name })
			.from(clubs)
			.where(inArray(clubs.id, clubIds));
	},

	findScoreRowsByRoundIds: async (roundIds) => {
		if (roundIds.length === 0) return [];
		return db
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
	},
});
