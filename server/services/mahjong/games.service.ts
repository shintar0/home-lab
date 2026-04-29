import type { GameWithScores } from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { GamesRepository } from "../../repositories/mahjong/games.repository.js";

/** [一覧取得] 対局IDに紐づくゲーム一覧をスコア付きで取得 */
export const getMatchGames = async (
	matchId: number,
	repo: GamesRepository,
): Promise<GameWithScores[]> => {
	return await repo.findByMatchId(matchId);
};

/** [新規作成] ゲームとスコアをトランザクションで一括作成 */
export const createGame = async (
	data: {
		match_id: number;
		scores: { player_id: number; score: number }[];
	},
	repo: GamesRepository,
): Promise<GameWithScores> => {
	return await repo.create(data);
};

/** [更新] ゲームのスコアを全削除して再登録し、最新状態を返す */
export const updateGame = async (
	id: number,
	scores: { player_id: number; score: number }[],
	repo: GamesRepository,
): Promise<GameWithScores> => {
	const result = await repo.update(id, scores);
	if (!result) {
		throw new NotFoundError(`Game with ID ${id} not found.`);
	}
	return result;
};

/** [削除] ゲームとスコアをトランザクションで削除 */
export const deleteGame = async (
	id: number,
	repo: GamesRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Game with ID ${id} not found.`);
	}
};
