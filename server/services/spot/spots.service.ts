import type { Spot } from "../../../types/spot.js";
import type {
	SpotBodyInput,
	SpotQueryInput,
} from "../../../validations/spot/spots.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { SpotsRepository } from "../../repositories/spot/spots.repository.js";

/** [一覧取得] スポット一覧を取得（訪問済みフィルタ可能） */
export const getSpots = async (
	query: SpotQueryInput,
	repo: SpotsRepository,
): Promise<Spot[]> => {
	return repo.findAll({ visited: query.visited });
};

/** [1件取得] スポットを1件取得 */
export const getSpotById = async (
	id: number,
	repo: SpotsRepository,
): Promise<Spot> => {
	const spot = await repo.findById(id);
	if (!spot) {
		throw new NotFoundError(`Spot with ID ${id} not found.`);
	}
	return spot;
};

/** [新規作成] スポットを新規作成 */
export const createSpot = async (
	body: SpotBodyInput,
	repo: SpotsRepository,
): Promise<Spot> => {
	return repo.create({
		name: body.name,
		tags: body.tags ?? null,
		chain_id: body.chain_id ?? null,
		lat: body.lat ?? null,
		lng: body.lng ?? null,
		address: body.address ?? null,
		url: body.url ?? null,
		memo: body.memo ?? null,
		visited: body.visited,
		visited_date: body.visited_date ?? null,
		rating: body.rating ?? null,
	});
};

/** [更新] スポットを更新 */
export const updateSpot = async (
	id: number,
	body: SpotBodyInput,
	repo: SpotsRepository,
): Promise<Spot> => {
	const updated = await repo.update(id, {
		name: body.name,
		tags: body.tags ?? null,
		chain_id: body.chain_id ?? null,
		lat: body.lat ?? null,
		lng: body.lng ?? null,
		address: body.address ?? null,
		url: body.url ?? null,
		memo: body.memo ?? null,
		visited: body.visited,
		visited_date: body.visited_date ?? null,
		rating: body.rating ?? null,
	});
	if (!updated) {
		throw new NotFoundError(`Spot with ID ${id} not found.`);
	}
	return updated;
};

/** [削除] スポットを削除 */
export const deleteSpot = async (
	id: number,
	repo: SpotsRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Spot with ID ${id} not found.`);
	}
};
