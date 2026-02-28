import { bookmarks } from "../db/schema/bookmark";

/**
 * ブックマーク（schema: bookmark, table: bookmarks）
 * @property id - ブックマークID（主キー）
 * @property url - 保存したURL
 * @property title - タイトル（OGPから自動取得、編集可）
 * @property thumbnail_url - サムネイル画像URL（OGPから自動取得）
 * @property tags - タグ（複数可）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Bookmark = typeof bookmarks.$inferSelect;
