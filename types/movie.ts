import {
	movieMovieTags,
	movies,
	movieTags,
	movieThumbnails,
} from "../db/schema/movie.js";

/**
 * 動画メタデータ（schema: movie, table: movies）
 * @property id - 動画ID（主キー）
 * @property title - 動画タイトル
 * @property r2_key - R2上のファイルパス
 * @property duration_sec - 動画の長さ（秒）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Movie = typeof movies.$inferSelect;

/** 動画サムネイル（schema: movie, table: movie_thumbnails） */
export type MovieThumbnail = typeof movieThumbnails.$inferSelect;

/** 動画タグ（schema: movie, table: tags） */
export type MovieTag = typeof movieTags.$inferSelect;

/** 動画チタグ中間テーブル（schema: movie, table: movie_tags） */
export type MovieMovieTag = typeof movieMovieTags.$inferSelect;

/** タグ付き動画（一覧取得のレスポンス用） */
export interface MovieWithTags extends Movie {
	/** 紐付けられたタグ一覧 */
	tags: MovieTag[];
}

/** 動画詳細レスポンス（署名付き再生URLを含む） */
export interface MovieDetail extends Movie {
	/** 署名付き再生URL */
	play_url: string;
}
