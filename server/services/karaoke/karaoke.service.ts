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
	KaraokeSongWithDetails,
} from "../../../types/karaoke.js";
import type {
	KaraokeCreateInput,
	KaraokeUpdateInput,
} from "../../../validations/karaoke/song.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] カラオケ曲一覧をアーティスト・シチュエーション込みで取得
 * @param situationId 指定時はそのシチュエーションが付いた曲のみ返す
 * @param artistId 指定時はそのアーティストの曲のみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns アーティスト・シチュエーション付き曲の配列
 */
export const getKaraokeSongs = async (
	db: typeof import("../../db.js").db,
	situationId?: number,
	artistId?: number,
): Promise<KaraokeSongWithDetails[]> => {
	// ベースクエリ（アーティストをJOIN）
	const baseQuery = db
		.select({ song: karaokeSongs, artist: karaokeArtists })
		.from(karaokeSongs)
		.innerJoin(karaokeArtists, eq(karaokeSongs.artist_id, karaokeArtists.id));

	let rows: { song: KaraokeSong; artist: KaraokeArtist }[];

	if (situationId !== undefined) {
		// シチュエーションIDでフィルタリング：song_situations との INNER JOIN で絞り込む
		rows = await baseQuery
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
		// INNER JOIN で重複が発生する可能性があるため dedup する
		const seen = new Set<number>();
		rows = rows.filter((r) => {
			if (seen.has(r.song.id)) return false;
			seen.add(r.song.id);
			return true;
		});
	} else if (artistId !== undefined) {
		rows = await baseQuery
			.where(eq(karaokeSongs.artist_id, artistId))
			.orderBy(karaokeSongs.title);
	} else {
		rows = await baseQuery.orderBy(karaokeSongs.title);
	}

	if (rows.length === 0) {
		return [];
	}

	// 取得した曲に紐づくシチュエーションを一括取得してマージする
	const songIds = rows.map((r) => r.song.id);
	const situationRows = await db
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

	// song_id をキーにシチュエーションをグループ化する
	const situationsBySongId = new Map<number, KaraokeSituation[]>();
	for (const row of situationRows) {
		const list = situationsBySongId.get(row.song_id) ?? [];
		list.push(row.situation);
		situationsBySongId.set(row.song_id, list);
	}

	return rows.map((r) => ({
		...r.song,
		artist: r.artist,
		situations: situationsBySongId.get(r.song.id) ?? [],
	}));
};

/**
 * [1件取得] カラオケ曲を1件取得
 * @param id 曲ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns アーティスト・シチュエーション付き曲
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const getKaraokeSongById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<KaraokeSongWithDetails> => {
	const rows = await db
		.select({ song: karaokeSongs, artist: karaokeArtists })
		.from(karaokeSongs)
		.innerJoin(karaokeArtists, eq(karaokeSongs.artist_id, karaokeArtists.id))
		.where(eq(karaokeSongs.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Karaoke song with ID ${id} not found.`);
	}
	const { song, artist } = rows[0];
	const situations = await getSituationsForSong(song.id, db);
	return { ...song, artist, situations };
};

/**
 * [新規作成] カラオケ曲を新規作成
 * @param body リクエストボディ（situation_idsが含まれる場合はシチュエーションも紐付ける）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された曲（アーティスト・シチュエーション情報含む）
 */
export const createKaraokeSong = async (
	body: KaraokeCreateInput,
	db: typeof import("../../db.js").db,
): Promise<KaraokeSongWithDetails> => {
	const result = await db
		.insert(karaokeSongs)
		.values({
			title: body.title,
			artist_id: body.artist_id,
			thumbnail: body.thumbnail ?? null,
			difficulty: body.difficulty,
			proficiency: body.proficiency,
			has_sung: body.has_sung ?? false,
		})
		.returning();
	const song = result[0];

	// 指定されたシチュエーションを曲に紐付ける
	if (body.situation_ids.length > 0) {
		await db.insert(karaokeSongSituations).values(
			body.situation_ids.map((situationId) => ({
				song_id: song.id,
				situation_id: situationId,
			})),
		);
	}

	return getKaraokeSongById(song.id, db);
};

/**
 * [更新] カラオケ曲のメタデータを更新
 * @param id 曲ID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された曲
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const updateKaraokeSong = async (
	id: number,
	body: KaraokeUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<KaraokeSongWithDetails> => {
	const result = await db
		.update(karaokeSongs)
		.set({ ...body, updated_at: new Date() })
		.where(eq(karaokeSongs.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Karaoke song with ID ${id} not found.`);
	}
	return getKaraokeSongById(id, db);
};

/**
 * [削除] カラオケ曲をDBから削除
 * @param id 曲ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const deleteKaraokeSong = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(karaokeSongs)
		.where(eq(karaokeSongs.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Karaoke song with ID ${id} not found.`);
	}
};

/** [内部ヘルパー] 曲IDに紐づくシチュエーション一覧を取得 */
const getSituationsForSong = async (
	songId: number,
	db: typeof import("../../db.js").db,
): Promise<KaraokeSituation[]> => {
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
};
