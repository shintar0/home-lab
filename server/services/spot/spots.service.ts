import { and, eq } from "drizzle-orm";
import { spots } from "../../../db/schema/spot.js";
import type { Spot } from "../../../types/spot.js";
import type {
	SpotBodyInput,
	SpotQueryInput,
} from "../../../validations/spot/spots.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] スポット一覧を取得（ジャンル・訪問済みフィルタ可能）
 * @param query フィルタ条件
 * @param db Drizzle ORMのDBインスタンス
 * @returns スポットの配列
 */
export const getSpots = async (
	query: SpotQueryInput,
	db: typeof import("../../db.js").db,
): Promise<Spot[]> => {
	const conditions = [];

	if (query.genre !== undefined) {
		conditions.push(eq(spots.genre, query.genre));
	}
	if (query.visited !== undefined) {
		conditions.push(eq(spots.visited, query.visited));
	}

	return await db
		.select()
		.from(spots)
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(spots.created_at);
};

/**
 * [1件取得] スポットを1件取得
 * @param id スポットID
 * @param db Drizzle ORMのDBインスタンス
 * @returns スポット
 * @throws {NotFoundError} スポットが見つからない場合
 */
export const getSpotById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Spot> => {
	const rows = await db.select().from(spots).where(eq(spots.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Spot with ID ${id} not found.`);
	}
	return rows[0];
};

/**
 * [新規作成] スポットを新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたスポット
 */
export const createSpot = async (
	body: SpotBodyInput,
	db: typeof import("../../db.js").db,
): Promise<Spot> => {
	const result = await db
		.insert(spots)
		.values({
			name: body.name,
			genre: body.genre,
			tags: body.tags ?? null,
			lat: body.lat ?? null,
			lng: body.lng ?? null,
			address: body.address ?? null,
			url: body.url ?? null,
			memo: body.memo ?? null,
			visited: body.visited,
			visited_date: body.visited_date ?? null,
			rating: body.rating ?? null,
		})
		.returning();
	return result[0];
};

/**
 * [更新] スポットを更新
 * @param id スポットID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたスポット
 * @throws {NotFoundError} スポットが見つからない場合
 */
export const updateSpot = async (
	id: number,
	body: SpotBodyInput,
	db: typeof import("../../db.js").db,
): Promise<Spot> => {
	const result = await db
		.update(spots)
		.set({
			name: body.name,
			genre: body.genre,
			tags: body.tags ?? null,
			lat: body.lat ?? null,
			lng: body.lng ?? null,
			address: body.address ?? null,
			url: body.url ?? null,
			memo: body.memo ?? null,
			visited: body.visited,
			visited_date: body.visited_date ?? null,
			rating: body.rating ?? null,
			updated_at: new Date(),
		})
		.where(eq(spots.id, id))
		.returning();

	if (result.length === 0) {
		throw new NotFoundError(`Spot with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] スポットを削除
 * @param id スポットID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} スポットが見つからない場合
 */
export const deleteSpot = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(spots).where(eq(spots.id, id)).returning();
	if (result.length === 0) {
		throw new NotFoundError(`Spot with ID ${id} not found.`);
	}
};
