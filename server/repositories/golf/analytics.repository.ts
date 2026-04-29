import { desc, eq, inArray } from "drizzle-orm";
import { holes, rounds, scores } from "../../../db/schema/golf.js";

type DbType = typeof import("../../db.js").db;

export type AnalyticsRoundRow = { id: number; played_at: Date };

export type AnalyticsScoreRow = {
	round_id: number;
	strokes: number;
	putters: number;
	par: number;
	tee_shot_direction: string | null;
	tee_shot_result: string | null;
	ob: number | null;
	bunker: number | null;
	penalty: number | null;
};

export interface AnalyticsRepository {
	findAllRounds(): Promise<AnalyticsRoundRow[]>;
	findScoreRowsByRoundIds(roundIds: number[]): Promise<AnalyticsScoreRow[]>;
}

export const createAnalyticsRepository = (db: DbType): AnalyticsRepository => ({
	findAllRounds: async () =>
		db
			.select({ id: rounds.id, played_at: rounds.played_at })
			.from(rounds)
			.orderBy(desc(rounds.played_at)),

	findScoreRowsByRoundIds: async (roundIds) => {
		if (roundIds.length === 0) return [];
		return db
			.select({
				round_id: scores.round_id,
				strokes: scores.strokes,
				putters: scores.putters,
				par: holes.par,
				tee_shot_direction: scores.tee_shot_direction,
				tee_shot_result: scores.tee_shot_result,
				ob: scores.ob,
				bunker: scores.bunker,
				penalty: scores.penalty,
			})
			.from(scores)
			.innerJoin(holes, eq(scores.hole_id, holes.id))
			.where(
				roundIds.length === 1
					? eq(scores.round_id, roundIds[0])
					: inArray(scores.round_id, roundIds),
			);
	},
});
