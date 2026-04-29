import type {
	KaraokeSituation,
	KaraokeSongSituation,
} from "../../../types/karaoke.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { KaraokeSituationRepository } from "../../repositories/karaoke/karaokeSituation.repository.js";

/** [一覧取得] 全シチュエーションを名前順で取得 */
export const getKaraokeSituations = async (
	repo: KaraokeSituationRepository,
): Promise<KaraokeSituation[]> => {
	return repo.findAll();
};

/** [新規作成] シチュエーションを新規作成 */
export const createKaraokeSituation = async (
	name: string,
	repo: KaraokeSituationRepository,
): Promise<KaraokeSituation> => {
	return repo.create(name);
};

/** [削除] シチュエーションを削除（関連する song_situations も cascade で削除される） */
export const deleteKaraokeSituation = async (
	id: number,
	repo: KaraokeSituationRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Karaoke situation with ID ${id} not found.`);
	}
};

/** [曲別取得] 指定曲IDのシチュエーション一覧を取得 */
export const getSituationsBySongId = async (
	songId: number,
	repo: KaraokeSituationRepository,
): Promise<KaraokeSituation[]> => {
	return repo.findBySongId(songId);
};

/** [シチュエーション付け] 曲にシチュエーションを付ける（既に付いている場合はそのまま返す） */
export const attachSituationToSong = async (
	songId: number,
	situationId: number,
	repo: KaraokeSituationRepository,
): Promise<KaraokeSongSituation> => {
	return repo.attachToSong(songId, situationId);
};

/** [シチュエーション外し] 曲からシチュエーションを外す */
export const detachSituationFromSong = async (
	songId: number,
	situationId: number,
	repo: KaraokeSituationRepository,
): Promise<void> => {
	const deleted = await repo.detachFromSong(songId, situationId);
	if (!deleted) {
		throw new NotFoundError(
			`Karaoke song_situation song_id=${songId} situation_id=${situationId} not found.`,
		);
	}
};
