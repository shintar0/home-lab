import { movies } from "../db/schema/movie";

/**
 * 動画メタデータ（schema: movie, table: movies）
 * @property id - 動画ID（主キー）
 * @property title - 動画タイトル
 * @property r2_key - R2上のファイルパス
 * @property duration_sec - 動画の長さ（秒）
 * @property thumbnail_key - サムネイル画像のR2キー
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Movie = typeof movies.$inferSelect;

/** 動画詳細レスポンス（署名付き再生URLを含む） */
export interface MovieDetail extends Movie {
	/** 署名付き再生URL */
	play_url: string;
}
