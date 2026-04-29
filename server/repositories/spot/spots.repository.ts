import { and, eq } from "drizzle-orm";
import { spots } from "../../../db/schema/spot.js";
import type { Spot } from "../../../types/spot.js";

type DbType = typeof import("../../db.js").db;

export type FindSpotsOptions = {
	visited?: boolean;
};

export type SpotValues = Omit<Spot, "id" | "created_at" | "updated_at">;

export interface SpotsRepository {
	findAll(options: FindSpotsOptions): Promise<Spot[]>;
	findById(id: number): Promise<Spot | undefined>;
	create(values: SpotValues): Promise<Spot>;
	update(id: number, values: SpotValues): Promise<Spot | undefined>;
	delete(id: number): Promise<boolean>;
}

export const createSpotsRepository = (db: DbType): SpotsRepository => ({
	findAll: async ({ visited }) => {
		const conditions = [];
		if (visited !== undefined) {
			conditions.push(eq(spots.visited, visited));
		}
		return db
			.select()
			.from(spots)
			.where(conditions.length > 0 ? and(...conditions) : undefined)
			.orderBy(spots.created_at);
	},

	findById: async (id) => {
		const rows = await db.select().from(spots).where(eq(spots.id, id));
		return rows[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(spots).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(spots)
			.set({ ...values, updated_at: new Date() })
			.where(eq(spots.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db.delete(spots).where(eq(spots.id, id)).returning();
		return result.length > 0;
	},
});
