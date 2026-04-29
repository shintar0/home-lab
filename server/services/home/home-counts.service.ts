import type { HomeCounts } from "../../../types/home.js";
import type { HomeCountsRepository } from "../../repositories/home/home-counts.repository.js";

/**
 * HOMEページ用の各機能の登録件数を一括取得する
 * MANGA/MOVIE/BOOKMARKはsecret（hidden）・top-secret（super_secret）を除外した件数を返す
 */
export const getHomeCounts = async (
	repo: HomeCountsRepository,
): Promise<HomeCounts> => {
	return await repo.getCounts();
};
