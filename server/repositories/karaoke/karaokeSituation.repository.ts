import { and, eq } from "drizzle-orm";
import {
	karaokeSituations,
	karaokeSongSituations,
} from "../../../db/schema/karaoke.js";
import type {
	KaraokeSituation,
	KaraokeSongSituation,
} from "../../../types/karaoke.js";

type DbType = typeof import("../../db.js").db;

export interface KaraokeSituationRepository {
	findAll(): Promise<KaraokeSituation[]>;
	create(name: string): Promise<KaraokeSituation>;
	delete(id: number): Promise<boolean>;
	findBySongId(songId: number): Promise<KaraokeSituation[]>;
	/** 既に紐付けが存在する場合は既存レコードを返す。新規の場合は作成して返す */
	attachToSong(
		songId: number,
		situationId: number,
	): Promise<KaraokeSongSituation>;
	detachFromSong(songId: number, situationId: number): Promise<boolean>;
}

export const createKaraokeSituationRepository = (
	db: DbType,
): KaraokeSituationRepository => ({
	findAll: async () => {
		return db.select().from(karaokeSituations).orderBy(karaokeSituations.name);
	},

	create: async (name) => {
		const result = await db
			.insert(karaokeSituations)
			.values({ name })
			.returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(karaokeSituations)
			.where(eq(karaokeSituations.id, id))
			.returning();
		return result.length > 0;
	},

	findBySongId: async (songId) => {
		const rows = await db
			.select({ situation: karaokeSituations })
			.from(karaokeSongSituations)
			.innerJoin(
				karaokeSituations,
				eq(karaokeSongSituations.situation_id, karaokeSituations.id),
			)
			.where(eq(karaokeSongSituations.song_id, songId))
			.orderBy(karaokeSituations.name);
		return rows.map((r) => r.situation);
	},

	attachToSong: async (songId, situationId) => {
		const existing = await db
			.select()
			.from(karaokeSongSituations)
			.where(
				and(
					eq(karaokeSongSituations.song_id, songId),
					eq(karaokeSongSituations.situation_id, situationId),
				),
			)
			.limit(1);
		if (existing.length > 0) {
			return existing[0];
		}
		const result = await db
			.insert(karaokeSongSituations)
			.values({ song_id: songId, situation_id: situationId })
			.returning();
		return result[0];
	},

	detachFromSong: async (songId, situationId) => {
		const result = await db
			.delete(karaokeSongSituations)
			.where(
				and(
					eq(karaokeSongSituations.song_id, songId),
					eq(karaokeSongSituations.situation_id, situationId),
				),
			)
			.returning();
		return result.length > 0;
	},
});
