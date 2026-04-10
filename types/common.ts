import { settings } from "../db/schema/common.js";

/**
 * 設定（schema: common, table: settings）
 * @property key - 設定キー（主キー）
 * @property value - 設定値
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Settings = typeof settings.$inferSelect;

/** アナウンスの重要度 */
export type AnnouncementLevel = "info" | "warning" | "error" | "success";

/**
 * アナウンス（画面上部に表示するお知らせ）
 * @property id - アナウンスID（一意な識別子）
 * @property message - 表示メッセージ
 * @property level - 重要度（DaisyUIのalertクラスに対応）
 */
export type Announcement = {
	id: string;
	message: string;
	level: AnnouncementLevel;
};
