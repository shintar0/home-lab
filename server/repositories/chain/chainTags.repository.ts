import { eq } from "drizzle-orm";
import { chainTags } from "../../../db/schema/chain.js";
import type { ChainTag } from "../../../types/chain.js";

type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface ChainTagsRepository {
	findAll(): Promise<ChainTag[]>;
	create(name: string): Promise<ChainTag>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createChainTagsRepository = (db: DbType): ChainTagsRepository => ({
	/** [一覧取得] チェーン店タグを名前順で取得する */
	findAll: async () => {
		return await db.select().from(chainTags).orderBy(chainTags.name);
	},

	/** [新規作成] チェーン店タグを新規作成する */
	create: async (name) => {
		const result = await db.insert(chainTags).values({ name }).returning();
		return result[0];
	},

	/** [削除] チェーン店タグを削除する（関連する chain_chain_tags も cascade で削除される） */
	delete: async (id) => {
		const result = await db
			.delete(chainTags)
			.where(eq(chainTags.id, id))
			.returning();
		return result.length > 0;
	},
});
