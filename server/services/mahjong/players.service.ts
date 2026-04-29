import type { Players } from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { PlayersRepository } from "../../repositories/mahjong/players.repository.js";

/** [一覧取得] 全プレーヤーを名前順で取得 */
export const getPlayers = async (
	repo: PlayersRepository,
): Promise<Players[]> => {
	return await repo.findAll();
};

/** [個別取得] IDでプレーヤーを取得
 * @throws {NotFoundError} プレーヤーが見つからない場合
 */
export const getPlayerById = async (
	id: number,
	repo: PlayersRepository,
): Promise<Players> => {
	const player = await repo.findById(id);
	if (!player) {
		throw new NotFoundError(`Player with ID ${id} not found.`);
	}
	return player;
};

/** [新規作成] プレーヤーを新規作成 */
export const createPlayer = async (
	newPlayer: Omit<Players, "id" | "created_at" | "updated_at">,
	repo: PlayersRepository,
): Promise<Players> => {
	return await repo.create(newPlayer);
};

/** [更新] プレーヤーを更新
 * @throws {NotFoundError} プレーヤーが見つからない場合
 */
export const updatePlayer = async (
	id: number,
	newPlayer: Omit<Players, "id" | "created_at" | "updated_at">,
	repo: PlayersRepository,
): Promise<Players> => {
	const result = await repo.update(id, newPlayer);
	if (!result) {
		throw new NotFoundError(`Player with ID ${id} not found.`);
	}
	return result;
};

/** [削除] プレーヤーを削除
 * @throws {NotFoundError} プレーヤーが見つからない場合
 */
export const deletePlayer = async (
	id: number,
	repo: PlayersRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Player with ID ${id} not found.`);
	}
};
