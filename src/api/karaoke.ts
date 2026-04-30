import type {
	KaraokeArtist,
	KaraokeSituation,
	KaraokeSongSituation,
	KaraokeSongWithDetails,
} from "../../types/karaoke";
import { request } from "./client";

/** 曲登録リクエスト */
export interface KaraokeCreateBody {
	title: string;
	artist_id: number;
	/** base64形式のサムネイル画像（任意） */
	thumbnail?: string | null;
	difficulty: "easy" | "normal" | "hard";
	proficiency: "owned" | "almost" | "vague";
	has_sung?: boolean;
	/**
	 * 歌えるか（デフォルト: true）
	 * false を送るのは「音域・リズム等の理由で歌えない」と明示的に判定した場合のみ。
	 * 通常は省略してよい（= 歌える）。
	 */
	can_sing?: boolean;
	/** キーシフト（-12〜+12、0は原曲キー。-12は1オクターブ下げ） */
	key_shift?: number;
	/** 登録時に付与するシチュエーションIDの配列 */
	situation_ids?: number[];
}

/** 曲更新リクエスト */
export interface KaraokeUpdateBody {
	title?: string;
	artist_id?: number;
	thumbnail?: string | null;
	difficulty?: "easy" | "normal" | "hard";
	proficiency?: "owned" | "almost" | "vague";
	has_sung?: boolean;
	/**
	 * 歌えるか（false = 歌えない判定済み）
	 * 省略時は変更しない。明示的に判定を更新する場合のみ送信する。
	 */
	can_sing?: boolean;
	/** キーシフト（-12〜+12、0は原曲キー。-12は1オクターブ下げ） */
	key_shift?: number;
}

/** カラオケ曲一覧を取得（situation_id / artist_id 指定時はフィルタリング） */
export const getKaraokeSongs = (
	situationId?: number,
	artistId?: number,
): Promise<KaraokeSongWithDetails[]> => {
	const params: Record<string, string> = {};
	if (situationId !== undefined) params.situation_id = String(situationId);
	if (artistId !== undefined) params.artist_id = String(artistId);
	return request<KaraokeSongWithDetails[]>("/karaoke", { params });
};

/** カラオケ曲詳細を取得 */
export const getKaraokeSongById = (
	id: number,
): Promise<KaraokeSongWithDetails> =>
	request<KaraokeSongWithDetails>(`/karaoke/${id}`);

/** カラオケ曲を新規登録 */
export const createKaraokeSong = (
	body: KaraokeCreateBody,
): Promise<KaraokeSongWithDetails> =>
	request<KaraokeSongWithDetails>("/karaoke", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** カラオケ曲を更新 */
export const updateKaraokeSong = (
	id: number,
	body: KaraokeUpdateBody,
): Promise<KaraokeSongWithDetails> =>
	request<KaraokeSongWithDetails>(`/karaoke/${id}`, {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

/** カラオケ曲を削除 */
export const deleteKaraokeSong = (id: number): Promise<void> =>
	request<void>(`/karaoke/${id}`, { method: "DELETE" });

// ---- アーティスト操作 ----

/** 全アーティスト一覧を取得 */
export const getKaraokeArtists = (): Promise<KaraokeArtist[]> =>
	request<KaraokeArtist[]>("/karaoke/artists");

/** アーティストを新規作成 */
export const createKaraokeArtist = (name: string): Promise<KaraokeArtist> =>
	request<KaraokeArtist>("/karaoke/artists", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ name }),
	});

/** アーティストを削除 */
export const deleteKaraokeArtist = (artistId: number): Promise<void> =>
	request<void>(`/karaoke/artists/${artistId}`, { method: "DELETE" });

// ---- シチュエーション操作 ----

/** 全シチュエーション一覧を取得 */
export const getKaraokeSituations = (): Promise<KaraokeSituation[]> =>
	request<KaraokeSituation[]>("/karaoke/situations");

/** シチュエーションを新規作成 */
export const createKaraokeSituation = (
	name: string,
): Promise<KaraokeSituation> =>
	request<KaraokeSituation>("/karaoke/situations", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ name }),
	});

/** シチュエーションを削除 */
export const deleteKaraokeSituation = (situationId: number): Promise<void> =>
	request<void>(`/karaoke/situations/${situationId}`, { method: "DELETE" });

/** 曲にシチュエーションを付ける */
export const attachSituationToKaraokeSong = (
	songId: number,
	situationId: number,
): Promise<KaraokeSongSituation> =>
	request<KaraokeSongSituation>(`/karaoke/${songId}/situations`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ situation_id: situationId }),
	});

/** 曲からシチュエーションを外す */
export const detachSituationFromKaraokeSong = (
	songId: number,
	situationId: number,
): Promise<void> =>
	request<void>(`/karaoke/${songId}/situations/${situationId}`, {
		method: "DELETE",
	});
