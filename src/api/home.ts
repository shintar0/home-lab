import type { HomeCounts } from "../../types/home.js";
import { request } from "./client.js";

/**
 * Home画面用の各機能の登録件数を取得する
 * MANGA/MOVIE/BOOKMARKはsecret/top-secretを除いた件数
 */
export const getHomeCounts = (): Promise<HomeCounts> =>
	request<HomeCounts>("/home/counts");
