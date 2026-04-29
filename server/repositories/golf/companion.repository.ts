import { and, asc, eq, inArray } from "drizzle-orm";
import { companions, roundCompanions } from "../../../db/schema/golf.js";
import type { Companion } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;
type CompanionValues = { name: string; icon?: string | null };

export interface CompanionRepository {
	findAll(): Promise<Companion[]>;
	findById(id: number): Promise<Companion | undefined>;
	create(values: CompanionValues): Promise<Companion>;
	update(id: number, values: CompanionValues): Promise<Companion | undefined>;
	delete(id: number): Promise<boolean>;
	findByRoundId(roundId: number): Promise<Companion[]>;
	/** 既に紐付いている場合はスキップする（冪等） */
	attachToRound(roundId: number, companionId: number): Promise<void>;
	detachFromRound(roundId: number, companionId: number): Promise<boolean>;
}

export const createCompanionRepository = (db: DbType): CompanionRepository => ({
	findAll: async () =>
		db.select().from(companions).orderBy(asc(companions.name)),

	findById: async (id) => {
		const rows = await db
			.select()
			.from(companions)
			.where(eq(companions.id, id))
			.limit(1);
		return rows[0];
	},

	create: async (values) => {
		const rows = await db
			.insert(companions)
			.values({ name: values.name, icon: values.icon ?? null })
			.returning();
		return rows[0];
	},

	update: async (id, values) => {
		const rows = await db
			.update(companions)
			.set({
				name: values.name,
				icon: values.icon ?? null,
				updated_at: new Date(),
			})
			.where(eq(companions.id, id))
			.returning();
		return rows[0];
	},

	delete: async (id) => {
		const rows = await db
			.delete(companions)
			.where(eq(companions.id, id))
			.returning();
		return rows.length > 0;
	},

	findByRoundId: async (roundId) => {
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

	attachToRound: async (roundId, companionId) => {
		const existing = await db
			.select()
			.from(roundCompanions)
			.where(eq(roundCompanions.round_id, roundId))
			.limit(100);
		if (existing.some((r) => r.companion_id === companionId)) return;
		await db
			.insert(roundCompanions)
			.values({ round_id: roundId, companion_id: companionId });
	},

	detachFromRound: async (roundId, companionId) => {
		const rows = await db
			.delete(roundCompanions)
			.where(
				and(
					eq(roundCompanions.round_id, roundId),
					eq(roundCompanions.companion_id, companionId),
				),
			)
			.returning();
		return rows.length > 0;
	},
});
