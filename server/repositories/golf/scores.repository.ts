import { eq } from "drizzle-orm";
import { scores } from "../../../db/schema/golf.js";
import type { Scores } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;
type ScoresValues = Omit<
	Scores,
	| "id"
	| "created_at"
	| "updated_at"
	| "tee_shot_club"
	| "tee_shot_direction"
	| "tee_shot_result"
	| "ob"
	| "bunker"
	| "penalty"
> & {
	tee_shot_club?: string | null;
	tee_shot_direction?: string | null;
	tee_shot_result?: string | null;
	ob?: number | null;
	bunker?: number | null;
	penalty?: number | null;
};

export interface ScoresRepository {
	findAll(): Promise<Scores[]>;
	findById(id: number): Promise<Scores | undefined>;
	create(values: ScoresValues): Promise<Scores>;
	update(id: number, values: ScoresValues): Promise<Scores | undefined>;
	delete(id: number): Promise<boolean>;
}

export const createScoresRepository = (db: DbType): ScoresRepository => ({
	findAll: async () => db.select().from(scores),

	findById: async (id) => {
		const result = await db
			.select()
			.from(scores)
			.where(eq(scores.id, id))
			.limit(1);
		return result[0];
	},

	create: async (values) => {
		const result = await db
			.insert(scores)
			.values({
				...values,
				tee_shot_club: values.tee_shot_club ?? null,
				tee_shot_direction: values.tee_shot_direction ?? null,
				tee_shot_result: values.tee_shot_result ?? null,
				ob: values.ob ?? null,
				bunker: values.bunker ?? null,
				penalty: values.penalty ?? null,
			})
			.returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(scores)
			.set({
				round_id: values.round_id,
				hole_id: values.hole_id,
				strokes: values.strokes,
				putters: values.putters,
				tee_shot_club: values.tee_shot_club ?? null,
				tee_shot_direction: values.tee_shot_direction ?? null,
				tee_shot_result: values.tee_shot_result ?? null,
				ob: values.ob ?? null,
				bunker: values.bunker,
				penalty: values.penalty,
				updated_at: new Date(),
			})
			.where(eq(scores.id, id))
			.returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db.delete(scores).where(eq(scores.id, id)).returning();
		return result.length > 0;
	},
});
