import { spots } from "../db/schema/spot";

/**
 * スポットのジャンル
 * restaurant: ごはん屋さん・カフェ
 * shopping: ショッピング・お土産
 * leisure: レジャー施設・観光スポット
 * accommodation: 宿泊施設・旅館・ホテル
 * other: その他
 */
export type SpotGenre =
	| "restaurant"
	| "shopping"
	| "leisure"
	| "accommodation"
	| "other";

/**
 * スポット（schema: spot, table: spots）
 * @property id - スポットID（主キー）
 * @property name - スポット名
 * @property genre - ジャンル
 * @property tags - タグ（高級・ファミリーなど）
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
