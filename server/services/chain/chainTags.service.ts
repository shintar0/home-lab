import type { ChainTag } from "../../../types/chain.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ChainTagsRepository } from "../../repositories/chain/chainTags.repository.js";

/** [一覧取得] チェーン店タグを名前順で取得 */
export const getChainTags = async (
	repo: ChainTagsRepository,
): Promise<ChainTag[]> => {
	return await repo.findAll();
};

/** [新規作成] チェーン店タグを新規作成 */
export const createChainTag = async (
	name: string,
	repo: ChainTagsRepository,
): Promise<ChainTag> => {
	return await repo.create(name);
};

/** [削除] チェーン店タグを削除（関連する chain_chain_tags も cascade で削除される）
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteChainTag = async (
	id: number,
	repo: ChainTagsRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Chain tag with ID ${id} not found.`);
	}
};
