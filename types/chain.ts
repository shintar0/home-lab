import { chainChainTags, chainStores, chainTags } from "../db/schema/chain.js";

/**
 * チェーン店（schema: chain, table: chain_stores）
 * @property id - チェーン店ID（主キー）
 * @property name - 店名
 * @property domain - Favicon表示用ドメイン（例: www.mcdonalds.com）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type ChainStore = typeof chainStores.$inferSelect;

/**
 * チェーン店タグ（schema: chain, table: chain_tags）
 * @property id - タグID（主キー）
 * @property name - タグ名（ユニーク）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type ChainTag = typeof chainTags.$inferSelect;

/**
 * チェーン店・タグ中間テーブル（schema: chain, table: chain_chain_tags）
 */
export type ChainChainTag = typeof chainChainTags.$inferSelect;

/**
 * タグ一覧付きチェーン店
 */
export interface ChainStoreWithTags extends ChainStore {
	tags: ChainTag[];
}
