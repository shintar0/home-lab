import type { Companion } from "../../../types/golf.js";
import type { CompanionBodyInput } from "../../../validations/golf/companion.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { CompanionRepository } from "../../repositories/golf/companion.repository.js";

/** [一覧取得] 全同伴者を名前順で取得 */
export const getCompanions = async (
	repo: CompanionRepository,
): Promise<Companion[]> => {
	return repo.findAll();
};

/** [個別取得] IDで同伴者を取得 */
export const getCompanionById = async (
	id: number,
	repo: CompanionRepository,
): Promise<Companion> => {
	const companion = await repo.findById(id);
	if (!companion) {
		throw new NotFoundError(`Companion with ID ${id} not found.`);
	}
	return companion;
};

/** [作成] 同伴者を作成 */
export const createCompanion = async (
	data: CompanionBodyInput,
	repo: CompanionRepository,
): Promise<Companion> => {
	return repo.create({ name: data.name, icon: data.icon ?? null });
};

/** [更新] 同伴者情報を更新 */
export const updateCompanion = async (
	id: number,
	data: CompanionBodyInput,
	repo: CompanionRepository,
): Promise<Companion> => {
	const updated = await repo.update(id, {
		name: data.name,
		icon: data.icon ?? null,
	});
	if (!updated) {
		throw new NotFoundError(`Companion with ID ${id} not found.`);
	}
	return updated;
};

/** [削除] 同伴者を削除（round_companionsはcascade削除） */
export const deleteCompanion = async (
	id: number,
	repo: CompanionRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Companion with ID ${id} not found.`);
	}
};

/** [ラウンド別取得] ラウンドIDで紐づく同伴者一覧を取得 */
export const getCompanionsByRoundId = async (
	roundId: number,
	repo: CompanionRepository,
): Promise<Companion[]> => {
	return repo.findByRoundId(roundId);
};

/** [紐付け] ラウンドに同伴者を紐付ける（冪等: 既存の場合はスキップ） */
export const attachCompanionToRound = async (
	roundId: number,
	companionId: number,
	repo: CompanionRepository,
): Promise<void> => {
	return repo.attachToRound(roundId, companionId);
};

/** [紐付け解除] ラウンドから同伴者を外す */
export const detachCompanionFromRound = async (
	roundId: number,
	companionId: number,
	repo: CompanionRepository,
): Promise<void> => {
	const deleted = await repo.detachFromRound(roundId, companionId);
	if (!deleted) {
		throw new NotFoundError(
			`Round companion relation (round_id: ${roundId}, companion_id: ${companionId}) not found.`,
		);
	}
};
