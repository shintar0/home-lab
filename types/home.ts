/** HOMEページ用の各機能の件数 */
export type HomeCounts = {
	/** ブックマーク数（secret/top-secretを除く） */
	bookmark: number;
	/** 漫画数（secret/top-secretを除く） */
	manga: number;
	/** 動画数（secret/top-secretを除く） */
	movie: number;
	/** パスワード数 */
	password: number;
	/** ノート数 */
	note: number;
	/** スポット数 */
	spot: number;
	/** メール通知ブラックリスト数 */
	mailBlacklist: number;
};
