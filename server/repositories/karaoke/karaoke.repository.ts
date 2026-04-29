import { and, eq, inArray } from "drizzle-orm";
import {
	karaokeArtists,
	karaokeSituations,
	karaokeSongSituations,
	karaokeSongs,
} from "../../../db/schema/karaoke.js";
import type {
	KaraokeArtist,
	KaraokeSituation,
	KaraokeSong,
} from "../../../types/karaoke.js";

type DbType = typeof import("../../db.js").db;

export type FindKaraokeSongsOptions = {
	situationId?: number;
	artistId?: number;
};

export type KaraokeSongRow = { song: KaraokeSong; artist: KaraokeArtist };
export type KaraokeSituationRow = {
	song_id: number;
	situation: KaraokeSituation;
};
export type KaraokeSongValues = Omit<
	KaraokeSong,
	"id" | "created_at" | "updated_at"
>;
export type KaraokeSongUpdateValues = Partial<
	Omit<KaraokeSong, "id" | "created_at" | "updated_at">
>;

export interface KaraokeRepository {
	findSongs(options: FindKaraokeSongsOptions): Promise<KaraokeSongRow[]>;
	findSituationsBySongIds(songIds: number[]): Promise<KaraokeSituationRow[]>;
	findSongWithArtist(id: number): Promise<KaraokeSongRow | undefined>;
	findSituationsBySongId(songId: number): Promise<KaraokeSituation[]>;
	createSong(values: KaraokeSongValues): Promise<KaraokeSong>;
	attachSituations(songId: number, situationIds: number[]): Promise<void>;
	updateSong(
		id: number,
		values: KaraokeSongUpdateValues,
	): Promise<KaraokeSong | undefined>;
	deleteSong(id: number): Promise<boolean>;
}

export const createKaraokeRepository = (db: DbType): KaraokeRepository => ({
	findSongs: async ({ situationId, artistId }) => {
		const baseQuery = db
			.select({ song: karaokeSongs, artist: karaokeArtists })
			.from(karaokeSongs)
			.innerJoin(karaokeArtists, eq(karaokeSongs.artist_id, karaokeArtists.id));

		if (situationId !== undefined) {
			return baseQuery
				.innerJoin(
					karaokeSongSituations,
					and(
						eq(karaokeSongSituations.song_id, karaokeSongs.id),
						eq(karaokeSongSituations.situation_id, situationId),
					),
				)
				.where(
					artistId !== undefined
						? eq(karaokeSongs.artist_id, artistId)
						: undefined,
				)
				.orderBy(karaokeSongs.title);
		}
		if (artistId !== undefined) {
			return baseQuery
				.where(eq(karaokeSongs.artist_id, artistId))
				.orderBy(karaokeSongs.title);
		}
		return baseQuery.orderBy(karaokeSongs.title);
	},

	findSituationsBySongIds: async (songIds) => {
		if (songIds.length === 0) return [];
		return db
			.select({
				song_id: karaokeSongSituations.song_id,
				situation: karaokeSituations,
			})
			.from(karaokeSongSituations)
			.innerJoin(
				karaokeSituations,
				eq(karaokeSongSituations.situation_id, karaokeSituations.id),
			)
			.where(inArray(karaokeSongSituations.song_id, songIds))
			.orderBy(karaokeSituations.name);
	},

	findSongWithArtist: async (id) => {
		const rows = await db
			.select({ song: karaokeSongs, artist: karaokeArtists })
			.from(karaokeSongs)
			.innerJoin(karaokeArtists, eq(karaokeSongs.artist_id, karaokeArtists.id))
			.where(eq(karaokeSongs.id, id));
		return rows[0] ?? undefined;
	},

	findSituationsBySongId: async (songId) => {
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

	createSong: async (values) => {
		const result = await db.insert(karaokeSongs).values(values).returning();
		return result[0];
	},

	attachSituations: async (songId, situationIds) => {
		if (situationIds.length === 0) return;
		await db.insert(karaokeSongSituations).values(
			situationIds.map((situationId) => ({
				song_id: songId,
				situation_id: situationId,
			})),
		);
	},

	updateSong: async (id, values) => {
		const result = await db
			.update(karaokeSongs)
			.set({ ...values, updated_at: new Date() })
			.where(eq(karaokeSongs.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	deleteSong: async (id) => {
		const result = await db
			.delete(karaokeSongs)
			.where(eq(karaokeSongs.id, id))
			.returning();
		return result.length > 0;
	},
});
