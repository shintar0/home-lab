import type { Holes } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { HolesRepository } from "../../repositories/golf/holes.repository.js";

/** [一覧取得] 全ホールを取得 */
export const getHoles = async (repo: HolesRepository): Promise<Holes[]> => {
	return repo.findAll();
};

/** [個別取得] IDでホールを取得 */
export const getHoleById = async (
	id: number,
	repo: HolesRepository,
): Promise<Holes> => {
	const hole = await repo.findById(id);
	if (!hole) {
		throw new NotFoundError(`Hole with ID ${id} not found.`);
	}
	return hole;
};

/** [新規作成] ホールを新規作成 */
export const createHole = async (
	newHole: Omit<Holes, "id" | "created_at" | "updated_at" | "yards"> & {
		yards?: number | null;
	},
	repo: HolesRepository,
): Promise<Holes> => {
	return repo.create(newHole);
};

/** [更新] ホールを更新 */
export const updateHole = async (
	id: number,
	newHole: Omit<Holes, "id" | "created_at" | "updated_at" | "yards"> & {
		yards?: number | null;
	},
	repo: HolesRepository,
): Promise<Holes> => {
	const updated = await repo.update(id, newHole);
	if (!updated) {
		throw new NotFoundError(`Hole with ID ${id} not found.`);
	}
	return updated;
};

/** [削除] ホールを削除 */
export const deleteHole = async (
	id: number,
	repo: HolesRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Hole with ID ${id} not found.`);
	}
};
