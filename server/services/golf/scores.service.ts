import { eq } from "drizzle-orm";
import { scores } from "../../../db/schema/golf.js";
import type { Scores } from "../../../types/golf.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全スコアを取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全スコアの配列
 */
export const getScores = async (
	db: typeof import("../../db.js").db,
): Promise<Scores[]> => {
	return await db.select().from(scores);
};

/**
 * [個別取得] IDでスコアを取得
 * @param id スコアID
 * @param db Drizzle ORMのDBインスタンス
 * @return スコア
 * @throws {NotFoundError} スコアが見つからない場合
 */
export const getScoreById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Scores> => {
	const result = await db
		.select()
		.from(scores)
		.where(eq(scores.id, id))
		.limit(1);
	const score = result[0];
	if (!score) {
		throw new NotFoundError(`Score with ID ${id} not found.`);
	}
	return score;
};

/**
 * [新規作成] スコアを新規作成
 * @param newScore 新規作成するスコアデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたスコア
 */
export const createScore = async (
	newScore: Omit<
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
	},
	db: typeof import("../../db.js").db,
): Promise<Scores> => {
	const result = await db
		.insert(scores)
		.values({
			...newScore,
			tee_shot_club: newScore.tee_shot_club ?? null,
			tee_shot_direction: newScore.tee_shot_direction ?? null,
			tee_shot_result: newScore.tee_shot_result ?? null,
			ob: newScore.ob ?? null,
			bunker: newScore.bunker ?? null,
			penalty: newScore.penalty ?? null,
		})
		.returning();
	return result[0];
};

/**
 * [更新] スコアを更新
 * @param id スコアID
 * @param newScore 更新するスコアデータ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたスコア
 */
export const updateScore = async (
	id: number,
	newScore: Omit<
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
	},
	db: typeof import("../../db.js").db,
): Promise<Scores> => {
	const result = await db
		.update(scores)
		.set({
			round_id: newScore.round_id,
			hole_id: newScore.hole_id,
			strokes: newScore.strokes,
			putters: newScore.putters,
			tee_shot_club: newScore.tee_shot_club ?? null,
			tee_shot_direction: newScore.tee_shot_direction ?? null,
			tee_shot_result: newScore.tee_shot_result ?? null,
			ob: newScore.ob ?? null,
			bunker: newScore.bunker,
			penalty: newScore.penalty,
			updated_at: new Date(),
		})
		.where(eq(scores.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Score with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] スコアを削除
 * @param id スコアID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} スコアが見つからない場合
 */
export const deleteScore = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(scores).where(eq(scores.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Score with ID ${id} not found.`);
	}
};
