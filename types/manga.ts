import { mangas } from "../db/schema/manga";

/**
 * 漫画メタデータ（schema: manga, table: mangas）
 * @property id - 漫画ID（主キー）
 * @property title - 漫画タイトル
 * @property r2_prefix - R2上のフォルダパス
 * @property page_count - 総ページ数
 * @property thumbnail_key - サムネイル画像のR2キー
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Manga = typeof mangas.$inferSelect;

/** 漫画詳細レスポンス（ページの署名付きURLリストを含む） */
export interface MangaDetail extends Manga {
	/** 各ページの署名付きURL（インデックス0が1ページ目） */
	page_urls: string[];
}
