import type { Histories } from "../../../types/recipe.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	FindHistoriesOptions,
	HistoriesRepository,
} from "../../repositories/recipe/histories.repository.js";

/** [一覧取得] 全履歴を取得（期間絞り込み可能） */
export const getRecipeHistories = async (
	options: FindHistoriesOptions,
	repo: HistoriesRepository,
): Promise<Histories[]> => {
	return await repo.findAll(options);
};

/** [個別取得] 指定IDの履歴を取得 */
export const getRecipeHistoryById = async (
	id: number,
	repo: HistoriesRepository,
): Promise<Histories> => {
	const history = await repo.findById(id);
	if (!history) {
		throw new NotFoundError(`Recipe history with ID ${id} not found.`);
	}
	return history;
};

/** [新規作成] レシピ履歴を新規作成 */
export const createRecipeHistory = async (
	newHistory: Omit<Histories, "id" | "created_at" | "updated_at">,
	repo: HistoriesRepository,
): Promise<Histories> => {
	return await repo.create(newHistory);
};

/** [更新] レシピ履歴を更新 */
export const updateRecipeHistory = async (
	id: number,
	newHistory: Omit<Histories, "id" | "created_at" | "updated_at">,
	repo: HistoriesRepository,
): Promise<Histories> => {
	const result = await repo.update(id, newHistory);
	if (!result) {
		throw new NotFoundError(`Recipe history with ID ${id} not found.`);
	}
	return result;
};

/** [削除] レシピ履歴を削除 */
export const deleteRecipeHistory = async (
	id: number,
	repo: HistoriesRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Recipe history with ID ${id} not found.`);
	}
};
