import { eq } from "drizzle-orm";
import { holes } from "../../../db/schema/golf.js";
import type { Holes } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全ホールを取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全ホールの配列
 */
export const getHoles = async (
	db: typeof import("../../db.js").db,
): Promise<Holes[]> => {
	return await db.select().from(holes);
};

/**
 * [個別取得] IDでホールを取得
 * @param id ホールID
 * @param db Drizzle ORMのDBインスタンス
 * @return ホール
 * @throws {NotFoundError} ホールが見つからない場合
 */
export const getHoleById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Holes> => {
	const result = await db.select().from(holes).where(eq(holes.id, id)).limit(1);
	const hole = result[0];
	if (!hole) {
		throw new NotFoundError(`Hole with ID ${id} not found.`);
	}
	return hole;
};

/**
 * [新規作成] ホールを新規作成
 * @param newHole 新規作成するホールデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたホール
 */
export const createHole = async (
	newHole: Omit<Holes, "id" | "created_at" | "updated_at" | "yards"> & {
		yards?: number | null;
	},
	db: typeof import("../../db.js").db,
): Promise<Holes> => {
	const result = await db
		.insert(holes)
		.values({ ...newHole, yards: newHole.yards ?? null })
		.returning();
	return result[0];
};

/**
 * [更新] ホールを更新
 * @param id ホールID
 * @param newHole 更新するホールデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたホール
 */
export const updateHole = async (
	id: number,
	newHole: Omit<Holes, "id" | "created_at" | "updated_at" | "yards"> & {
		yards?: number | null;
	},
	db: typeof import("../../db.js").db,
): Promise<Holes> => {
	const result = await db
		.update(holes)
		.set({
			course_id: newHole.course_id,
			hole_number: newHole.hole_number,
			par: newHole.par,
			yards: newHole.yards,
			updated_at: new Date(),
		})
		.where(eq(holes.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Hole with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] ホールを削除
 * @param id ホールID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} ホールが見つからない場合
 */
export const deleteHole = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(holes).where(eq(holes.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Hole with ID ${id} not found.`);
	}
};
