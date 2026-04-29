import { eq } from "drizzle-orm";
import { karaokeArtists } from "../../../db/schema/karaoke.js";
import type { KaraokeArtist } from "../../../types/karaoke.js";

type DbType = typeof import("../../db.js").db;

export interface KaraokeArtistRepository {
	findAll(): Promise<KaraokeArtist[]>;
	create(name: string): Promise<KaraokeArtist>;
	delete(id: number): Promise<boolean>;
}

export const createKaraokeArtistRepository = (
	db: DbType,
): KaraokeArtistRepository => ({
	findAll: async () => {
		return db.select().from(karaokeArtists).orderBy(karaokeArtists.name);
	},

	create: async (name) => {
		const result = await db.insert(karaokeArtists).values({ name }).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(karaokeArtists)
			.where(eq(karaokeArtists.id, id))
			.returning();
		return result.length > 0;
	},
});
