import type { Clubs, ClubTag, ClubWithTags } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ClubsRepository } from "../../repositories/golf/clubs.repository.js";

/** [一覧取得] 全ゴルフ場をタグ付きで取得 */
export const getClubs = async (
	repo: ClubsRepository,
): Promise<ClubWithTags[]> => {
	const clubRows = await repo.findAll();
	if (clubRows.length === 0) return [];

	const clubIds = clubRows.map((c) => c.id);
	const tagRows = await repo.findTagsByClubIds(clubIds);

	const tagsByClubId = new Map<number, ClubTag[]>();
	for (const row of tagRows) {
		const list = tagsByClubId.get(row.club_id) ?? [];
		list.push(row.tag);
		tagsByClubId.set(row.club_id, list);
	}

	return clubRows.map((c) => ({ ...c, tags: tagsByClubId.get(c.id) ?? [] }));
};

/** [個別取得] IDでゴルフ場を取得 */
export const getClubById = async (
	id: number,
	repo: ClubsRepository,
): Promise<Clubs> => {
	const club = await repo.findById(id);
	if (!club) {
		throw new NotFoundError(`Club with ID ${id} not found.`);
	}
	return club;
};

/** [新規作成] ゴルフ場を新規作成 */
export const createClub = async (
	newClub: Omit<Clubs, "id" | "created_at" | "updated_at">,
	repo: ClubsRepository,
): Promise<Clubs> => {
	return repo.create(newClub);
};

/** [更新] ゴルフ場を更新 */
export const updateClub = async (
	id: number,
	newClub: Omit<Clubs, "id" | "created_at" | "updated_at">,
	repo: ClubsRepository,
): Promise<Clubs> => {
	const updated = await repo.update(id, newClub);
	if (!updated) {
		throw new NotFoundError(`Club with ID ${id} not found.`);
	}
	return updated;
};

/** [削除] ゴルフ場を削除 */
export const deleteClub = async (
	id: number,
	repo: ClubsRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Club with ID ${id} not found.`);
	}
};
