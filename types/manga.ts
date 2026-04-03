import {
	mangaAuthors,
	mangaBooks,
	mangaBookThumbnails,
	mangaCircles,
	mangaMangaTags,
	mangas,
	mangaTags,
	mangaThumbnails,
} from "../db/schema/manga.js";

/**
 * 漫画メタデータ（schema: manga, table: mangas）
 * @property id - 漫画ID（主キー）
 * @property title - 漫画タイトル
 * @property r2_prefix - R2上のフォルダパス
 * @property page_count - 総ページ数
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Manga = typeof mangas.$inferSelect;

/** 漫画サムネイル（schema: manga, table: manga_thumbnails） */
export type MangaThumbnail = typeof mangaThumbnails.$inferSelect;

/** 漫画タグ（schema: manga, table: tags） */
export type MangaTag = typeof mangaTags.$inferSelect;

/** 漫画チタグ中間テーブル（schema: manga, table: manga_tags） */
export type MangaMangaTag = typeof mangaMangaTags.$inferSelect;

/** 作者（schema: manga, table: authors） */
export type MangaAuthor = typeof mangaAuthors.$inferSelect;

/** サークル（schema: manga, table: circles） */
export type MangaCircle = typeof mangaCircles.$inferSelect;

/** 単行本（schema: manga, table: books） */
export type MangaBook = typeof mangaBooks.$inferSelect;

/** 単行本表紙（schema: manga, table: book_thumbnails） */
export type MangaBookThumbnail = typeof mangaBookThumbnails.$inferSelect;

/** タグ付き漫画（一覧取得のレスポンス用） */
export interface MangaWithTags extends Manga {
	/** 紐付けられたタグ一覧 */
	tags: MangaTag[];
}

/** 漫画詳細レスポンス（ページの署名付きURLリストを含む） */
export interface MangaDetail extends Manga {
	/** 各ページの署名付きURL（インデックス0が1ページ目） */
	page_urls: string[];
}
