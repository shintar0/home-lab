import type {
	KaraokeSituation,
	KaraokeSongWithDetails,
} from "../../../types/karaoke.js";
import type {
	KaraokeCreateInput,
	KaraokeUpdateInput,
} from "../../../validations/karaoke/song.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	FindKaraokeSongsOptions,
	KaraokeRepository,
} from "../../repositories/karaoke/karaoke.repository.js";

/** [内部ヘルパー] songIdsに紐づくシチュエーションをMap形式で一括取得 */
const fetchSituationMap = async (
	songIds: number[],
	repo: KaraokeRepository,
): Promise<Map<number, KaraokeSituation[]>> => {
	const situationRows = await repo.findSituationsBySongIds(songIds);
	const map = new Map<number, KaraokeSituation[]>();
	for (const row of situationRows) {
		const list = map.get(row.song_id) ?? [];
		list.push(row.situation);
		map.set(row.song_id, list);
	}
	return map;
};

/**
 * [一覧取得] カラオケ曲一覧をアーティスト・シチュエーション込みで取得
 * @param options situationId / artistId でフィルタリング可能
 */
export const getKaraokeSongs = async (
	options: FindKaraokeSongsOptions,
	repo: KaraokeRepository,
): Promise<KaraokeSongWithDetails[]> => {
	const rows = await repo.findSongs(options);
	if (rows.length === 0) return [];

	const songIds = rows.map((r) => r.song.id);
	const situationsBySongId = await fetchSituationMap(songIds, repo);

	return rows.map((r) => ({
		...r.song,
		artist: r.artist,
		situations: situationsBySongId.get(r.song.id) ?? [],
	}));
};

/**
 * [1件取得] カラオケ曲を1件取得
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const getKaraokeSongById = async (
	id: number,
	repo: KaraokeRepository,
): Promise<KaraokeSongWithDetails> => {
	const row = await repo.findSongWithArtist(id);
	if (!row) {
		throw new NotFoundError(`Karaoke song with ID ${id} not found.`);
	}
	const situations = await repo.findSituationsBySongId(row.song.id);
	return { ...row.song, artist: row.artist, situations };
};

/** [新規作成] カラオケ曲を新規作成 */
export const createKaraokeSong = async (
	body: KaraokeCreateInput,
	repo: KaraokeRepository,
): Promise<KaraokeSongWithDetails> => {
	const song = await repo.createSong({
		title: body.title,
		artist_id: body.artist_id,
		thumbnail: body.thumbnail ?? null,
		difficulty: body.difficulty,
		proficiency: body.proficiency,
		has_sung: body.has_sung ?? false,
		can_sing: body.can_sing ?? true,
		key_shift: body.key_shift ?? 0,
	});
	await repo.attachSituations(song.id, body.situation_ids);
	return getKaraokeSongById(song.id, repo);
};

/**
 * [更新] カラオケ曲のメタデータを更新
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const updateKaraokeSong = async (
	id: number,
	body: KaraokeUpdateInput,
	repo: KaraokeRepository,
): Promise<KaraokeSongWithDetails> => {
	const updated = await repo.updateSong(id, body);
	if (!updated) {
		throw new NotFoundError(`Karaoke song with ID ${id} not found.`);
	}
	return getKaraokeSongById(id, repo);
};

/**
 * [削除] カラオケ曲をDBから削除
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const deleteKaraokeSong = async (
	id: number,
	repo: KaraokeRepository,
): Promise<void> => {
	const deleted = await repo.deleteSong(id);
	if (!deleted) {
		throw new NotFoundError(`Karaoke song with ID ${id} not found.`);
	}
};
