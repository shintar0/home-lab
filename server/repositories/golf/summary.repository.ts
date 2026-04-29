import { between, sql } from "drizzle-orm";
import {
	clubs,
	courses,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";

type DbType = typeof import("../../db.js").db;

export type SummaryRoundRow = {
	id: number;
	played_at: Date;
};

export type ScoreSumRow = {
	round_id: number;
	total_strokes: number;
	total_putters: number;
};

export type SummaryRoundCourseRow = {
	round_id: number;
	course_id: number;
	order: number;
};

export type SummaryCourseRow = {
	id: number;
	name: string;
	club_id: number;
};

export type SummaryClubRow = {
	id: number;
	name: string;
};

export interface SummaryRepository {
	findRoundsBetween(startDate: Date, endDate: Date): Promise<SummaryRoundRow[]>;
	findScoreSumsByRoundIds(roundIds: number[]): Promise<ScoreSumRow[]>;
	findRoundCoursesByRoundIds(
		roundIds: number[],
	): Promise<SummaryRoundCourseRow[]>;
	findCoursesByIds(courseIds: number[]): Promise<SummaryCourseRow[]>;
	findClubsByIds(clubIds: number[]): Promise<SummaryClubRow[]>;
}

export const createSummaryRepository = (db: DbType): SummaryRepository => ({
	findRoundsBetween: async (startDate, endDate) =>
		db
			.select({ id: rounds.id, played_at: rounds.played_at })
			.from(rounds)
			.where(between(rounds.played_at, startDate, endDate)),

	findScoreSumsByRoundIds: async (roundIds) => {
		if (roundIds.length === 0) return [];
		return db
			.select({
				round_id: scores.round_id,
				total_strokes: sql<number>`sum(${scores.strokes})::int`,
				total_putters: sql<number>`sum(${scores.putters})::int`,
			})
			.from(scores)
			.where(sql`${scores.round_id} IN (${sql.join(roundIds, sql`, `)})`)
			.groupBy(scores.round_id);
	},

	findRoundCoursesByRoundIds: async (roundIds) => {
		if (roundIds.length === 0) return [];
		return db
			.select({
				round_id: roundCourses.round_id,
				course_id: roundCourses.course_id,
				order: roundCourses.order,
			})
			.from(roundCourses)
			.where(sql`${roundCourses.round_id} IN (${sql.join(roundIds, sql`, `)})`);
	},

	findCoursesByIds: async (courseIds) => {
		if (courseIds.length === 0) return [];
		return db
			.select({ id: courses.id, name: courses.name, club_id: courses.club_id })
			.from(courses)
			.where(sql`${courses.id} IN (${sql.join(courseIds, sql`, `)})`);
	},

	findClubsByIds: async (clubIds) => {
		if (clubIds.length === 0) return [];
		return db
			.select({ id: clubs.id, name: clubs.name })
			.from(clubs)
			.where(sql`${clubs.id} IN (${sql.join(clubIds, sql`, `)})`);
	},
});
