import { eq, inArray } from "drizzle-orm";
import {
	chainChainTags,
	chainStores,
	chainTags,
} from "../../../db/schema/chain.js";
import type {
	ChainStore,
	ChainStoreWithTags,
	ChainTag,
} from "../../../types/chain.js";
import type { ChainStoreBodyInput } from "../../../validations/chain/chainStores.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [内部ヘルパー] チェーン店配列にタグを付けて返す
 */
const attachTagsToChainStores = async (
	chainRows: ChainStore[],
	db: typeof import("../../db.js").db,
): Promise<ChainStoreWithTags[]> => {
	if (chainRows.length === 0) return [];
	const ids = chainRows.map((c) => c.id);
	const tagRows = await db
		.select({
			chain_id: chainChainTags.chain_id,
			tag: chainTags,
		})
		.from(chainChainTags)
		.innerJoin(chainTags, eq(chainChainTags.tag_id, chainTags.id))
		.where(inArray(chainChainTags.chain_id, ids))
		.orderBy(chainTags.name);

	const tagsByChainId = new Map<number, ChainTag[]>();
	for (const row of tagRows) {
		const list = tagsByChainId.get(row.chain_id) ?? [];
		list.push(row.tag);
		tagsByChainId.set(row.chain_id, list);
	}
	return chainRows.map((c) => ({
		...c,
		tags: tagsByChainId.get(c.id) ?? [],
	}));
};

/**
 * [一覧取得] チェーン店一覧をタグ込みで取得
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグ付きチェーン店の配列
 */
export const getChainStores = async (
	db: typeof import("../../db.js").db,
): Promise<ChainStoreWithTags[]> => {
	const rows = await db.select().from(chainStores).orderBy(chainStores.name);
	return await attachTagsToChainStores(rows, db);
};

/**
 * [1件取得] チェーン店を1件取得
 * @param id チェーン店ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグ付きチェーン店
 * @throws {NotFoundError} チェーン店が見つからない場合
 */
export const getChainStoreById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<ChainStoreWithTags> => {
	const rows = await db
		.select()
		.from(chainStores)
		.where(eq(chainStores.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Chain store with ID ${id} not found.`);
	}
	const [result] = await attachTagsToChainStores(rows, db);
	return result;
};

/**
 * [新規作成] チェーン店を新規作成（tag_ids が指定された場合はタグも同時に追加）
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたタグ付きチェーン店
 */
export const createChainStore = async (
	body: ChainStoreBodyInput,
	db: typeof import("../../db.js").db,
): Promise<ChainStoreWithTags> => {
	const [chainStore] = await db
		.insert(chainStores)
		.values({
			name: body.name,
			icon: body.icon ?? null,
		})
		.returning();

	// tag_ids があればタグを一括追加
	if (body.tag_ids && body.tag_ids.length > 0) {
		await db
			.insert(chainChainTags)
			.values(
				body.tag_ids.map((tagId) => ({
					chain_id: chainStore.id,
					tag_id: tagId,
				})),
			)
			.onConflictDoNothing();
	}

	const [result] = await attachTagsToChainStores([chainStore], db);
	return result;
};

/**
 * [更新] チェーン店を更新（tag_ids が指定された場合はタグを全置換）
 * @param id チェーン店ID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたタグ付きチェーン店
 * @throws {NotFoundError} チェーン店が見つからない場合
 */
export const updateChainStore = async (
	id: number,
	body: ChainStoreBodyInput,
	db: typeof import("../../db.js").db,
): Promise<ChainStoreWithTags> => {
	const result = await db
		.update(chainStores)
		.set({
			name: body.name,
			icon: body.icon ?? null,
			updated_at: new Date(),
		})
		.where(eq(chainStores.id, id))
		.returning();

	if (result.length === 0) {
		throw new NotFoundError(`Chain store with ID ${id} not found.`);
	}
	const [chainStore] = result;

	// tag_ids が指定された場合はタグを全置換（削除→再登録をトランザクションで保護）
	if (body.tag_ids !== undefined) {
		await db.transaction(async (tx) => {
			await tx.delete(chainChainTags).where(eq(chainChainTags.chain_id, id));
			if (body.tag_ids && body.tag_ids.length > 0) {
				await tx.insert(chainChainTags).values(
					body.tag_ids.map((tagId) => ({
						chain_id: id,
						tag_id: tagId,
					})),
				);
			}
		});
	}

	const [updated] = await attachTagsToChainStores([chainStore], db);
	return updated;
};

/**
 * [削除] チェーン店を削除
 * @param id チェーン店ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} チェーン店が見つからない場合
 */
export const deleteChainStore = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(chainStores)
		.where(eq(chainStores.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Chain store with ID ${id} not found.`);
	}
};
