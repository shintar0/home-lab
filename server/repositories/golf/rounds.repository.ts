import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import {
	clubs,
	companions,
	courses,
	holes,
	roundCompanions,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import type { Companion, Holes, Rounds } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;

export type RoundScoreSumRow = {
	round_id: number;
	total_score: number;
	total_putters: number;
};

export type RoundCourseRow = {
	round_id: number;
	course_id: number;
	order: number;
};

export type RoundCourseInfoRow = {
	course_id: number;
	course_name: string;
	club_id: number;
	club_name: string;
};

export type RoundScoreInfoRow = {
	hole_id: number;
	hole_number: number;
	par: number;
	yards: Holes["yards"];
	strokes: number;
	putters: number;
	tee_shot_club: string | null;
	tee_shot_direction: string | null;
	tee_shot_result: string | null;
	ob: number | null;
	bunker: number | null;
	penalty: number | null;
	course_id: number;
};

export interface RoundsRepository {
	findAll(): Promise<Rounds[]>;
	findAllRoundCourses(): Promise<RoundCourseRow[]>;
	findScoreSumsByRoundIds(roundIds: number[]): Promise<RoundScoreSumRow[]>;
	findById(id: number): Promise<Rounds | undefined>;
	findCourseInfosByRoundId(id: number): Promise<RoundCourseInfoRow[]>;
	findScoreInfosByRoundId(id: number): Promise<RoundScoreInfoRow[]>;
	findCompanionsByRoundId(roundId: number): Promise<Companion[]>;
	create(values: { played_at: Date }): Promise<Rounds>;
	createRoundCourses(values: RoundCourseRow[]): Promise<void>;
	update(id: number, values: { played_at: Date }): Promise<Rounds | undefined>;
	deleteRoundCoursesByRoundId(roundId: number): Promise<void>;
	delete(id: number): Promise<boolean>;
}

export const createRoundsRepository = (db: DbType): RoundsRepository => ({
	findAll: async () => db.select().from(rounds).orderBy(desc(rounds.played_at)),

	findAllRoundCourses: async () =>
		db
			.select({
				round_id: roundCourses.round_id,
				course_id: roundCourses.course_id,
				order: roundCourses.order,
			})
			.from(roundCourses),

	findScoreSumsByRoundIds: async (roundIds) => {
		if (roundIds.length === 0) return [];
		return db
			.select({
				round_id: scores.round_id,
				total_score: sql<number>`CAST(sum(${scores.strokes}) AS INTEGER)`,
				total_putters: sql<number>`CAST(sum(${scores.putters}) AS INTEGER)`,
			})
			.from(scores)
			.where(inArray(scores.round_id, roundIds))
			.groupBy(scores.round_id);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(rounds)
			.where(eq(rounds.id, id))
			.limit(1);
		return result[0];
	},

	findCourseInfosByRoundId: async (id) => {
		return db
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
	},

	findScoreInfosByRoundId: async (id) => {
		return db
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
	},

	findCompanionsByRoundId: async (roundId) => {
		const relations = await db
			.select({ companion_id: roundCompanions.companion_id })
			.from(roundCompanions)
			.where(eq(roundCompanions.round_id, roundId));
		if (relations.length === 0) return [];
		const ids = relations.map((r) => r.companion_id);
		return db
			.select()
			.from(companions)
			.where(inArray(companions.id, ids))
			.orderBy(asc(companions.name));
	},

	create: async (values) => {
		const result = await db
			.insert(rounds)
			.values({ played_at: values.played_at })
			.returning();
		return result[0];
	},

	createRoundCourses: async (values) => {
		if (values.length === 0) return;
		await db.insert(roundCourses).values(values);
	},

	update: async (id, values) => {
		const result = await db
			.update(rounds)
			.set({ played_at: values.played_at, updated_at: new Date() })
			.where(eq(rounds.id, id))
			.returning();
		return result[0];
	},

	deleteRoundCoursesByRoundId: async (roundId) => {
		await db.delete(roundCourses).where(eq(roundCourses.round_id, roundId));
	},

	delete: async (id) => {
		await db.delete(roundCourses).where(eq(roundCourses.round_id, id));
		const result = await db.delete(rounds).where(eq(rounds.id, id)).returning();
		return result.length > 0;
	},
});
