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

type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface ChainStoresRepository {
	findAll(): Promise<ChainStore[]>;
	findById(id: number): Promise<ChainStore | undefined>;
	findAllWithTags(): Promise<ChainStoreWithTags[]>;
	findByIdWithTags(id: number): Promise<ChainStoreWithTags | undefined>;
	create(values: { name: string; domain?: string | null }): Promise<ChainStore>;
	createWithTags(
		values: { name: string; domain?: string | null },
		tagIds?: number[],
	): Promise<ChainStoreWithTags>;
	update(
		id: number,
		values: { name: string; domain?: string | null },
	): Promise<ChainStore | undefined>;
	updateWithTags(
		id: number,
		values: { name: string; domain?: string | null },
		tagIds?: number[],
	): Promise<ChainStoreWithTags | undefined>;
	delete(id: number): Promise<boolean>;
}

/**
 * チェーン店配列にタグを付けて返す内部ヘルパー
 * 複数テーブルのJOINを行いタグ情報をマージする
 */
const attachTagsToChainStores = async (
	chainRows: ChainStore[],
	db: DbType,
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

/** DrizzleORM を使った Repository の実装 */
export const createChainStoresRepository = (
	db: DbType,
): ChainStoresRepository => ({
	/** [一覧取得] チェーン店一覧を名前順で取得する */
	findAll: async () => {
		return await db.select().from(chainStores).orderBy(chainStores.name);
	},

	/** [1件取得] 指定IDのチェーン店を取得する */
	findById: async (id) => {
		const rows = await db
			.select()
			.from(chainStores)
			.where(eq(chainStores.id, id));
		return rows[0] ?? undefined;
	},

	/** [一覧取得] チェーン店一覧をタグ込みで取得する */
	findAllWithTags: async () => {
		const rows = await db.select().from(chainStores).orderBy(chainStores.name);
		return await attachTagsToChainStores(rows, db);
	},

	/** [1件取得] 指定IDのチェーン店をタグ込みで取得する */
	findByIdWithTags: async (id) => {
		const rows = await db
			.select()
			.from(chainStores)
			.where(eq(chainStores.id, id));
		if (rows.length === 0) return undefined;
		const [result] = await attachTagsToChainStores(rows, db);
		return result;
	},

	/** [新規作成] チェーン店を新規作成する（タグなし） */
	create: async (values) => {
		const [chainStore] = await db
			.insert(chainStores)
			.values({ name: values.name, domain: values.domain ?? null })
			.returning();
		return chainStore;
	},

	/**
	 * [新規作成] チェーン店を新規作成する（タグ付き）
	 * tag_ids が指定された場合はタグも同時に追加する
	 */
	createWithTags: async (values, tagIds) => {
		const [chainStore] = await db
			.insert(chainStores)
			.values({ name: values.name, domain: values.domain ?? null })
			.returning();

		// tag_ids があればタグを一括追加
		if (tagIds && tagIds.length > 0) {
			await db
				.insert(chainChainTags)
				.values(
					tagIds.map((tagId) => ({
						chain_id: chainStore.id,
						tag_id: tagId,
					})),
				)
				.onConflictDoNothing();
		}

		const [result] = await attachTagsToChainStores([chainStore], db);
		return result;
	},

	/** [更新] チェーン店を更新する（タグなし） */
	update: async (id, values) => {
		const result = await db
			.update(chainStores)
			.set({
				name: values.name,
				domain: values.domain ?? null,
				updated_at: new Date(),
			})
			.where(eq(chainStores.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	/**
	 * [更新] チェーン店を更新する（タグ付き）
	 * tag_ids が指定された場合はタグを全置換（削除→再登録をトランザクションで保護）する
	 */
	updateWithTags: async (id, values, tagIds) => {
		const result = await db
			.update(chainStores)
			.set({
				name: values.name,
				domain: values.domain ?? null,
				updated_at: new Date(),
			})
			.where(eq(chainStores.id, id))
			.returning();

		if (result.length === 0) return undefined;
		const [chainStore] = result;

		// tag_ids が指定された場合はタグを全置換（削除→再登録をトランザクションで保護）
		if (tagIds !== undefined) {
			await db.transaction(async (tx) => {
				await tx.delete(chainChainTags).where(eq(chainChainTags.chain_id, id));
				if (tagIds.length > 0) {
					await tx.insert(chainChainTags).values(
						tagIds.map((tagId) => ({
							chain_id: id,
							tag_id: tagId,
						})),
					);
				}
			});
		}

		const [updated] = await attachTagsToChainStores([chainStore], db);
		return updated;
	},

	/** [削除] チェーン店を削除する */
	delete: async (id) => {
		const result = await db
			.delete(chainStores)
			.where(eq(chainStores.id, id))
			.returning();
		return result.length > 0;
	},
});
