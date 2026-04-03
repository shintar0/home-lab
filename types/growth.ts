import { children, records, standardGrowthData } from "../db/schema/growth.js";

/**
 * 子供（schema: growth, table: children）
 * @property id - 子供ID（主キー）
 * @property name - 名前（Not Null）
 * @property birth_date - 生年月日（Not Null）
 * @property sex - 性別（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Children = typeof children.$inferSelect;

/**
 * 記録（schema: growth, table: records）
 * @property id - 記録ID（主キー）
 * @property child_id - 子供ID（Not Null）
 * @property record_date - 記録日（Not Null）
 * @property height - 身長
 * @property weight - 体重
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Records = typeof records.$inferSelect;

/**
 * 標準発育値（schema: growth, table: standard_growth_data）
 * @property id - ID（主キー）
 * @property sex - 性別（'male' | 'female'）
 * @property age_months - 月齢
 * @property height_mean - 身長の平均値
 * @property height_sd - 身長の標準偏差
 * @property weight_mean - 体重の平均値
 * @property weight_sd - 体重の標準偏差
 */
export type StandardGrowthData = typeof standardGrowthData.$inferSelect;

/**
 * 標準発育値取得クエリパラメータ
 * @property sex - 性別フィルタ（省略時は両性別を返す）
 */
export interface GetStandardGrowthDataQuery {
	sex?: "male" | "female";
}
