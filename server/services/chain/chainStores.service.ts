import type { ChainStoreWithTags } from "../../../types/chain.js";
import type { ChainStoreBodyInput } from "../../../validations/chain/chainStores.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ChainStoresRepository } from "../../repositories/chain/chainStores.repository.js";

/** [一覧取得] チェーン店一覧をタグ込みで取得 */
export const getChainStores = async (
	repo: ChainStoresRepository,
): Promise<ChainStoreWithTags[]> => {
	return await repo.findAllWithTags();
};

/** [1件取得] チェーン店を1件取得
 * @throws {NotFoundError} チェーン店が見つからない場合
 */
export const getChainStoreById = async (
	id: number,
	repo: ChainStoresRepository,
): Promise<ChainStoreWithTags> => {
	const result = await repo.findByIdWithTags(id);
	if (!result) {
		throw new NotFoundError(`Chain store with ID ${id} not found.`);
	}
	return result;
};

/** [新規作成] チェーン店を新規作成（tag_ids が指定された場合はタグも同時に追加） */
export const createChainStore = async (
	body: ChainStoreBodyInput,
	repo: ChainStoresRepository,
): Promise<ChainStoreWithTags> => {
	return await repo.createWithTags(
		{ name: body.name, domain: body.domain ?? null },
		body.tag_ids ?? undefined,
	);
};

/** [更新] チェーン店を更新（tag_ids が指定された場合はタグを全置換）
 * @throws {NotFoundError} チェーン店が見つからない場合
 */
export const updateChainStore = async (
	id: number,
	body: ChainStoreBodyInput,
	repo: ChainStoresRepository,
): Promise<ChainStoreWithTags> => {
	const result = await repo.updateWithTags(
		id,
		{ name: body.name, domain: body.domain ?? null },
		body.tag_ids ?? undefined,
	);
	if (!result) {
		throw new NotFoundError(`Chain store with ID ${id} not found.`);
	}
	return result;
};

/** [削除] チェーン店を削除
 * @throws {NotFoundError} チェーン店が見つからない場合
 */
export const deleteChainStore = async (
	id: number,
	repo: ChainStoresRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Chain store with ID ${id} not found.`);
	}
};
