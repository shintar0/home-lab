import { and, asc, eq, inArray } from "drizzle-orm";
import { companions, roundCompanions } from "../../../db/schema/golf.js";
import type { Companion } from "../../../types/golf.js";
import type { CompanionBodyInput } from "../../../validations/golf/companion.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全同伴者を名前順で取得
 */
export const getCompanions = async (
	db: typeof import("../../db.js").db,
): Promise<Companion[]> => {
	return db.select().from(companions).orderBy(asc(companions.name));
};

/**
 * [個別取得] IDで同伴者を取得
 * @throws {NotFoundError} 同伴者が見つからない場合
 */
export const getCompanionById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<Companion> => {
	const rows = await db
		.select()
		.from(companions)
		.where(eq(companions.id, id))
		.limit(1);
	if (!rows[0]) {
		throw new NotFoundError(`Companion with ID ${id} not found.`);
	}
	return rows[0];
};

/**
 * [作成] 同伴者を作成
 */
export const createCompanion = async (
	data: CompanionBodyInput,
	db: typeof import("../../db.js").db,
): Promise<Companion> => {
	const rows = await db
		.insert(companions)
		.values({
			name: data.name,
			icon: data.icon ?? null,
		})
		.returning();
	return rows[0];
};

/**
 * [更新] 同伴者情報を更新
 * @throws {NotFoundError} 同伴者が見つからない場合
 */
export const updateCompanion = async (
	id: number,
	data: CompanionBodyInput,
	db: typeof import("../../db.js").db,
): Promise<Companion> => {
	const rows = await db
		.update(companions)
		.set({
			name: data.name,
			icon: data.icon ?? null,
			updated_at: new Date(),
		})
		.where(eq(companions.id, id))
		.returning();
	if (!rows[0]) {
		throw new NotFoundError(`Companion with ID ${id} not found.`);
	}
	return rows[0];
};

/**
 * [削除] 同伴者を削除（round_companionsはcascade削除）
 * @throws {NotFoundError} 同伴者が見つからない場合
 */
export const deleteCompanion = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const rows = await db
		.delete(companions)
		.where(eq(companions.id, id))
		.returning();
	if (!rows[0]) {
		throw new NotFoundError(`Companion with ID ${id} not found.`);
	}
};

/**
 * [ラウンド別取得] ラウンドIDで紐づく同伴者一覧を取得
 */
export const getCompanionsByRoundId = async (
	roundId: number,
	db: typeof import("../../db.js").db,
): Promise<Companion[]> => {
	const relations = await db
		.select({ companion_id: roundCompanions.companion_id })
		.from(roundCompanions)
		.where(eq(roundCompanions.round_id, roundId));

	if (relations.length === 0) return [];

	const ids = relations.map((r) => r.companion_id);
	return db
		.select()
		.from(companions)
		.where(inArray(companions.id, ids))
		.orderBy(asc(companions.name));
};

/**
 * [紐付け] ラウンドに同伴者を紐付ける（冪等: already existsは既存を返す）
 */
export const attachCompanionToRound = async (
	roundId: number,
	companionId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	// 既存チェック
	const existing = await db
		.select()
		.from(roundCompanions)
		.where(eq(roundCompanions.round_id, roundId))
		.limit(100);
	const alreadyExists = existing.some((r) => r.companion_id === companionId);
	if (alreadyExists) return;

	await db.insert(roundCompanions).values({
		round_id: roundId,
		companion_id: companionId,
	});
};

/**
 * [紐付け解除] ラウンドから同伴者を外す
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachCompanionFromRound = async (
	roundId: number,
	companionId: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const rows = await db
		.delete(roundCompanions)
		.where(
			and(
				eq(roundCompanions.round_id, roundId),
				eq(roundCompanions.companion_id, companionId),
			),
		)
		.returning();
	if (rows.length === 0) {
		throw new NotFoundError(
			`Round companion relation (round_id: ${roundId}, companion_id: ${companionId}) not found.`,
		);
	}
};
