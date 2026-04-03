import { settings } from "../db/schema/common.js";

/**
 * 設定（schema: common, table: settings）
 * @property key - 設定キー（主キー）
 * @property value - 設定値
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Settings = typeof settings.$inferSelect;
