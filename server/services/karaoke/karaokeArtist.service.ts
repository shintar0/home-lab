import type { KaraokeArtist } from "../../../types/karaoke.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { KaraokeArtistRepository } from "../../repositories/karaoke/karaokeArtist.repository.js";

/** [一覧取得] 全アーティストを名前順で取得 */
export const getKaraokeArtists = async (
	repo: KaraokeArtistRepository,
): Promise<KaraokeArtist[]> => {
	return repo.findAll();
};

/** [新規作成] アーティストを新規作成 */
export const createKaraokeArtist = async (
	name: string,
	repo: KaraokeArtistRepository,
): Promise<KaraokeArtist> => {
	return repo.create(name);
};

/** [削除] アーティストを削除 */
export const deleteKaraokeArtist = async (
	id: number,
	repo: KaraokeArtistRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Karaoke artist with ID ${id} not found.`);
	}
};
