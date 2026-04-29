import type { Children } from "../../../types/growth.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { ChildrenRepository } from "../../repositories/growth/children.repository.js";

/**
 * [一覧取得] 全子供を取得
 * @param repo ChildrenRepository
 * @return 全子供の配列
 */
export const getChildren = async (
	repo: ChildrenRepository,
): Promise<Children[]> => {
	return await repo.findAll();
};

/**
 * [個別取得] IDで子供を取得
 * @param id 子供ID
 * @param repo ChildrenRepository
 * @return 子供
 * @throws {NotFoundError} 子供が見つからない場合
 */
export const getChildById = async (
	id: number,
	repo: ChildrenRepository,
): Promise<Children> => {
	const child = await repo.findById(id);
	if (!child) {
		throw new NotFoundError(`Child with ID ${id} not found.`);
	}
	return child;
};

/**
 * [新規作成] 子供を新規作成
 * @param newChild 新規作成する子供データ
 * @param repo ChildrenRepository
 * @returns 作成された子供
 */
export const createChild = async (
	newChild: Omit<Children, "id" | "created_at" | "updated_at">,
	repo: ChildrenRepository,
): Promise<Children> => {
	return await repo.create(newChild);
};

/**
 * [更新] 子供を更新
 * @param id 子供ID
 * @param newChild 更新する子供データ
 * @param repo ChildrenRepository
 * @returns 更新された子供
 * @throws {NotFoundError} 子供が見つからない場合
 */
export const updateChild = async (
	id: number,
	newChild: Omit<Children, "id" | "created_at" | "updated_at">,
	repo: ChildrenRepository,
): Promise<Children> => {
	const result = await repo.update(id, newChild);
	if (!result) {
		throw new NotFoundError(`Child with ID ${id} not found.`);
	}
	return result;
};

/**
 * [削除] 子供を削除
 * @param id 子供ID
 * @param repo ChildrenRepository
 * @throws {NotFoundError} 子供が見つからない場合
 */
export const deleteChild = async (
	id: number,
	repo: ChildrenRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Child with ID ${id} not found.`);
	}
};
