import { eq, inArray } from "drizzle-orm";
import { clubClubTags, clubs, clubTags } from "../../../db/schema/golf.js";
import type { Clubs, ClubTag } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;
type ClubsValues = Omit<Clubs, "id" | "created_at" | "updated_at">;

export interface ClubsRepository {
	findAll(): Promise<Clubs[]>;
	findTagsByClubIds(
		clubIds: number[],
	): Promise<{ club_id: number; tag: ClubTag }[]>;
	findById(id: number): Promise<Clubs | undefined>;
	create(values: ClubsValues): Promise<Clubs>;
	update(id: number, values: ClubsValues): Promise<Clubs | undefined>;
	delete(id: number): Promise<boolean>;
}

export const createClubsRepository = (db: DbType): ClubsRepository => ({
	findAll: async () => db.select().from(clubs),

	findTagsByClubIds: async (clubIds) => {
		if (clubIds.length === 0) return [];
		return db
			.select({ club_id: clubClubTags.club_id, tag: clubTags })
			.from(clubClubTags)
			.innerJoin(clubTags, eq(clubClubTags.tag_id, clubTags.id))
			.where(inArray(clubClubTags.club_id, clubIds))
			.orderBy(clubTags.name);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(clubs)
			.where(eq(clubs.id, id))
			.limit(1);
		return result[0];
	},

	create: async (values) => {
		const result = await db.insert(clubs).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(clubs)
			.set({
				name: values.name,
				address: values.address,
				latitude: values.latitude,
				longitude: values.longitude,
				visited: values.visited,
				updated_at: new Date(),
			})
			.where(eq(clubs.id, id))
			.returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db.delete(clubs).where(eq(clubs.id, id)).returning();
		return result.length > 0;
	},
});
