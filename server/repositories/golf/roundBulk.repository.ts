import { and, eq } from "drizzle-orm";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";

type DbType = typeof import("../../db.js").db;

export type RoundBulkClubRow = { id: number };
export type RoundBulkCourseRow = { id: number };
export type RoundBulkRoundRow = { id: number; played_at: Date };

export type RoundBulkClubValues = {
	name: string;
	address?: string | null;
	latitude?: number | null;
	longitude?: number | null;
};

export type RoundBulkCourseValues = {
	club_id: number;
	name: string;
	hole_count: number;
};

export type RoundBulkHoleValues = {
	course_id: number;
	hole_number: number;
	par: number;
	yards?: number | null;
};

export type RoundBulkHoleParUpdate = {
	courseId: number;
	holeNumber: number;
	par: number;
	yards?: number | null;
};

export type RoundBulkScoreValues = {
	round_id: number;
	hole_id: number;
	strokes: number;
	putters: number;
	tee_shot_club?: string | null;
	tee_shot_direction?: string | null;
	tee_shot_result?: string | null;
	ob?: number | null;
	bunker?: number | null;
	penalty?: number | null;
};

export interface RoundBulkRepository {
	findClubById(id: number): Promise<RoundBulkClubRow | undefined>;
	createClub(values: RoundBulkClubValues): Promise<RoundBulkClubRow>;
	findCourseById(id: number): Promise<RoundBulkCourseRow | undefined>;
	createCourse(values: RoundBulkCourseValues): Promise<RoundBulkCourseRow>;
	createHoles(values: RoundBulkHoleValues[]): Promise<void>;
	updateHoleParByNumber(update: RoundBulkHoleParUpdate): Promise<void>;
	findRoundById(id: number): Promise<{ id: number } | undefined>;
	createRound(playedAt: Date): Promise<RoundBulkRoundRow>;
	createRoundCourses(
		values: { round_id: number; course_id: number; order: number }[],
	): Promise<void>;
	createScores(values: RoundBulkScoreValues[]): Promise<{ id: number }[]>;
	updateRound(id: number, playedAt: Date): Promise<RoundBulkRoundRow>;
	deleteRoundCoursesByRoundId(roundId: number): Promise<void>;
	deleteScoresByRoundId(roundId: number): Promise<void>;
	deleteRound(id: number): Promise<void>;
}

export const createRoundBulkRepository = (db: DbType): RoundBulkRepository => ({
	findClubById: async (id) => {
		const result = await db
			.select({ id: clubs.id })
			.from(clubs)
			.where(eq(clubs.id, id))
			.limit(1);
		return result[0];
	},

	createClub: async (values) => {
		const result = await db
			.insert(clubs)
			.values({
				name: values.name,
				address: values.address,
				latitude: values.latitude,
				longitude: values.longitude,
			})
			.returning({ id: clubs.id });
		return result[0];
	},

	findCourseById: async (id) => {
		const result = await db
			.select({ id: courses.id })
			.from(courses)
			.where(eq(courses.id, id))
			.limit(1);
		return result[0];
	},

	createCourse: async (values) => {
		const result = await db
			.insert(courses)
			.values(values)
			.returning({ id: courses.id });
		return result[0];
	},

	createHoles: async (values) => {
		if (values.length === 0) return;
		await db.insert(holes).values(values);
	},

	updateHoleParByNumber: async ({ courseId, holeNumber, par, yards }) => {
		await db
			.update(holes)
			.set({ par, yards: yards ?? null, updated_at: new Date() })
			.where(
				and(eq(holes.course_id, courseId), eq(holes.hole_number, holeNumber)),
			);
	},

	findRoundById: async (id) => {
		const result = await db
			.select({ id: rounds.id })
			.from(rounds)
			.where(eq(rounds.id, id))
			.limit(1);
		return result[0];
	},

	createRound: async (playedAt) => {
		const result = await db
			.insert(rounds)
			.values({ played_at: playedAt })
			.returning({ id: rounds.id, played_at: rounds.played_at });
		return result[0];
	},

	createRoundCourses: async (values) => {
		if (values.length === 0) return;
		await db.insert(roundCourses).values(values);
	},

	createScores: async (values) => {
		if (values.length === 0) return [];
		return db.insert(scores).values(values).returning({ id: scores.id });
	},

	updateRound: async (id, playedAt) => {
		const result = await db
			.update(rounds)
			.set({ played_at: playedAt, updated_at: new Date() })
			.where(eq(rounds.id, id))
			.returning({ id: rounds.id, played_at: rounds.played_at });
		return result[0];
	},

	deleteRoundCoursesByRoundId: async (roundId) => {
		await db.delete(roundCourses).where(eq(roundCourses.round_id, roundId));
	},

	deleteScoresByRoundId: async (roundId) => {
		await db.delete(scores).where(eq(scores.round_id, roundId));
	},

	deleteRound: async (id) => {
		await db.delete(rounds).where(eq(rounds.id, id));
	},
});
