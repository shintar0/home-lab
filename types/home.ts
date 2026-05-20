/** HOMEページ用の各機能の件数 */
export type HomeCounts = {
	/** ブックマーク数（secret/top-secretを除く） */
	bookmark: number;
	/** 漫画数（secret/top-secretを除く） */
	manga: number;
	/** 動画数（secret/top-secretを除く） */
	movie: number;
	/** スポット数 */
	spot: number;
	/** メール通知ブラックリスト数 */
	mailBlacklist: number;
};
