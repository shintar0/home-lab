import type { Scores } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ScoresRepository } from "../../repositories/golf/scores.repository.js";

type ScoreInput = Omit<
	Scores,
	| "id"
	| "created_at"
	| "updated_at"
	| "tee_shot_club"
	| "tee_shot_direction"
	| "tee_shot_result"
	| "ob"
	| "bunker"
	| "penalty"
> & {
	tee_shot_club?: string | null;
	tee_shot_direction?: string | null;
	tee_shot_result?: string | null;
	ob?: number | null;
	bunker?: number | null;
	penalty?: number | null;
};

/** [一覧取得] 全スコアを取得 */
export const getScores = async (repo: ScoresRepository): Promise<Scores[]> => {
	return repo.findAll();
};

/** [個別取得] IDでスコアを取得 */
export const getScoreById = async (
	id: number,
	repo: ScoresRepository,
): Promise<Scores> => {
	const score = await repo.findById(id);
	if (!score) {
		throw new NotFoundError(`Score with ID ${id} not found.`);
	}
	return score;
};

/** [新規作成] スコアを新規作成 */
export const createScore = async (
	newScore: ScoreInput,
	repo: ScoresRepository,
): Promise<Scores> => {
	return repo.create(newScore);
};

/** [更新] スコアを更新 */
export const updateScore = async (
	id: number,
	newScore: ScoreInput,
	repo: ScoresRepository,
): Promise<Scores> => {
	const updated = await repo.update(id, newScore);
	if (!updated) {
		throw new NotFoundError(`Score with ID ${id} not found.`);
	}
	return updated;
};

/** [削除] スコアを削除 */
export const deleteScore = async (
	id: number,
	repo: ScoresRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Score with ID ${id} not found.`);
	}
};
