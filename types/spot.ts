import { spots } from "../db/schema/spot.js";

/**
 * スポット（schema: spot, table: spots）
 * @property id - スポットID（主キー）
 * @property name - スポット名
 * @property tags - タグ（グルメ・レジャーなどのジャンルを含む）
 * @property lat - 緯度
 * @property lng - 経度
 * @property address - 住所
 * @property url - 外部リンク（食べログ・公式サイトなど）
 * @property memo - メモ
 * @property visited - 訪問済みフラグ
 * @property visited_date - 訪問日
 * @property rating - 満足度（1〜5）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Spot = typeof spots.$inferSelect;
