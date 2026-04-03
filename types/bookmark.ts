import {
	bookmarkBookmarkTags,
	bookmarks,
	bookmarkTags,
} from "../db/schema/bookmark.js";

/**
 * ブックマーク（schema: bookmark, table: bookmarks）
 */
export type Bookmark = typeof bookmarks.$inferSelect;

/**
 * ブックマークタグ（schema: bookmark, table: bookmark_tags）
 */
export type BookmarkTag = typeof bookmarkTags.$inferSelect;

/**
 * ブックマーク・タグ中間テーブル（schema: bookmark, table: bookmark_bookmark_tags）
 */
export type BookmarkBookmarkTag = typeof bookmarkBookmarkTags.$inferSelect;

/**
 * タグ一覧付きブックマーク
 */
export interface BookmarkWithTags extends Bookmark {
	tags: BookmarkTag[];
}
