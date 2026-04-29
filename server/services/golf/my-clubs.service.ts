import type { MyClubs } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MyClubsRepository } from "../../repositories/golf/myClubs.repository.js";

/** [一覧取得] 全マイクラブをロフト角昇順で取得 */
export const getMyClubs = async (
	repo: MyClubsRepository,
): Promise<MyClubs[]> => {
	return repo.findAll();
};

/** [個別取得] IDでマイクラブを取得 */
export const getMyClubById = async (
	id: number,
	repo: MyClubsRepository,
): Promise<MyClubs> => {
	const club = await repo.findById(id);
	if (!club) {
		throw new NotFoundError(`MyClub with ID ${id} not found.`);
	}
	return club;
};

/** [新規作成] マイクラブを新規作成 */
export const createMyClub = async (
	data: Omit<MyClubs, "id" | "created_at" | "updated_at">,
	repo: MyClubsRepository,
): Promise<MyClubs> => {
	return repo.create(data);
};

/** [更新] マイクラブを更新 */
export const updateMyClub = async (
	id: number,
	data: Omit<MyClubs, "id" | "created_at" | "updated_at">,
	repo: MyClubsRepository,
): Promise<MyClubs> => {
	const updated = await repo.update(id, data);
	if (!updated) {
		throw new NotFoundError(`MyClub with ID ${id} not found.`);
	}
	return updated;
};

/** [削除] マイクラブを削除 */
export const deleteMyClub = async (
	id: number,
	repo: MyClubsRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`MyClub with ID ${id} not found.`);
	}
};
