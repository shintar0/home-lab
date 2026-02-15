import { children, records } from "../db/schema/growth";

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
 * @property height - 身長（Not Null）
 * @property weight - 体重（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Records = typeof records.$inferSelect;
