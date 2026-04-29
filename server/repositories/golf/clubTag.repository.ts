import { and, eq } from "drizzle-orm";
import { clubClubTags, clubTags } from "../../../db/schema/golf.js";
import type { ClubClubTag, ClubTag } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;

export interface ClubTagRepository {
	findAll(): Promise<ClubTag[]>;
	create(name: string): Promise<ClubTag>;
	delete(id: number): Promise<boolean>;
	findByClubId(clubId: number): Promise<ClubTag[]>;
	attachToClub(clubId: number, tagId: number): Promise<ClubClubTag>;
	detachFromClub(clubId: number, tagId: number): Promise<boolean>;
}

export const createClubTagRepository = (db: DbType): ClubTagRepository => ({
	findAll: async () => db.select().from(clubTags).orderBy(clubTags.name),

	create: async (name) => {
		const result = await db.insert(clubTags).values({ name }).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(clubTags)
			.where(eq(clubTags.id, id))
			.returning();
		return result.length > 0;
	},

	findByClubId: async (clubId) => {
		const rows = await db
			.select({ tag: clubTags })
			.from(clubClubTags)
			.innerJoin(clubTags, eq(clubClubTags.tag_id, clubTags.id))
			.where(eq(clubClubTags.club_id, clubId))
			.orderBy(clubTags.name);
		return rows.map((r) => r.tag);
	},

	/** 既存の紐付けがある場合はそのまま返す（冪等） */
	attachToClub: async (clubId, tagId) => {
		const existing = await db
			.select()
			.from(clubClubTags)
			.where(
				and(eq(clubClubTags.club_id, clubId), eq(clubClubTags.tag_id, tagId)),
			)
			.limit(1);
		if (existing.length > 0) return existing[0];
		const result = await db
			.insert(clubClubTags)
			.values({ club_id: clubId, tag_id: tagId })
			.returning();
		return result[0];
	},

	detachFromClub: async (clubId, tagId) => {
		const result = await db
			.delete(clubClubTags)
			.where(
				and(eq(clubClubTags.club_id, clubId), eq(clubClubTags.tag_id, tagId)),
			)
			.returning();
		return result.length > 0;
	},
});
