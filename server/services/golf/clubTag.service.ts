import type { ClubClubTag, ClubTag } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ClubTagRepository } from "../../repositories/golf/clubTag.repository.js";

/** [一覧取得] 全ゴルフ場タグを名前順で取得 */
export const getClubTags = async (
	repo: ClubTagRepository,
): Promise<ClubTag[]> => {
	return repo.findAll();
};

/** [新規作成] ゴルフ場タグを新規作成 */
export const createClubTag = async (
	name: string,
	repo: ClubTagRepository,
): Promise<ClubTag> => {
	return repo.create(name);
};

/** [削除] ゴルフ場タグを削除（関連する club_club_tags も cascade で削除される） */
export const deleteClubTag = async (
	id: number,
	repo: ClubTagRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Club tag with ID ${id} not found.`);
	}
};

/** [ゴルフ場別取得] 指定ゴルフ場IDのタグ一覧を取得 */
export const getTagsByClubId = async (
	clubId: number,
	repo: ClubTagRepository,
): Promise<ClubTag[]> => {
	return repo.findByClubId(clubId);
};

/** [タグ付け] ゴルフ場にタグを付ける（既に付いている場合はそのまま返す） */
export const attachTagToClub = async (
	clubId: number,
	tagId: number,
	repo: ClubTagRepository,
): Promise<ClubClubTag> => {
	return repo.attachToClub(clubId, tagId);
};

/** [タグ外し] ゴルフ場からタグを外す */
export const detachTagFromClub = async (
	clubId: number,
	tagId: number,
	repo: ClubTagRepository,
): Promise<void> => {
	const deleted = await repo.detachFromClub(clubId, tagId);
	if (!deleted) {
		throw new NotFoundError(
			`Club tag relation (club_id: ${clubId}, tag_id: ${tagId}) not found.`,
		);
	}
};
