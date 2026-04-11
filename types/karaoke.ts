import {
	karaokeArtists,
	karaokeSituations,
	karaokeSongSituations,
	karaokeSongs,
} from "../db/schema/karaoke.js";

/** カラオケアーティスト（schema: karaoke, table: artists） */
export type KaraokeArtist = typeof karaokeArtists.$inferSelect;

/** カラオケ曲（schema: karaoke, table: songs） */
export type KaraokeSong = typeof karaokeSongs.$inferSelect;

/** カラオケシチュエーション（schema: karaoke, table: situations） */
export type KaraokeSituation = typeof karaokeSituations.$inferSelect;

/** 曲とシチュエーションの中間テーブル（schema: karaoke, table: song_situations） */
export type KaraokeSongSituation = typeof karaokeSongSituations.$inferSelect;

/** アーティスト・シチュエーション付き曲（一覧取得のレスポンス用） */
export interface KaraokeSongWithDetails extends KaraokeSong {
	/** 紐付けられたアーティスト */
	artist: KaraokeArtist;
	/** 紐付けられたシチュエーション一覧 */
	situations: KaraokeSituation[];
}

/** 歌唱難易度 */
export type KaraokeDifficulty = "easy" | "normal" | "hard";

/** 習熟度 */
export type KaraokeProficiency = "owned" | "almost" | "vague";
