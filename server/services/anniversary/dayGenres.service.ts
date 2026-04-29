import type { DayGenres } from "../../../types/anniversary.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { DayGenresRepository } from "../../repositories/anniversary/dayGenres.repository.js";

/**
 * [記念日別取得] 指定記念日IDのジャンル紐付け一覧を取得
 * @param dayId 記念日ID
 * @param repo DayGenresRepository
 * @return ジャンル紐付けの配列
 */
export const getAnniversaryDayGenresByDayId = async (
	dayId: number,
	repo: DayGenresRepository,
): Promise<DayGenres[]> => {
	return await repo.findByDayId(dayId);
};

/**
 * [新規作成] 記念日とジャンルを紐付け
 * @param newDayGenre 新規作成する紐付けデータ
 * @param repo DayGenresRepository
 * @returns 作成された紐付け
 */
export const createAnniversaryDayGenre = async (
	newDayGenre: Omit<DayGenres, "id" | "created_at" | "updated_at">,
	repo: DayGenresRepository,
): Promise<DayGenres> => {
	return await repo.create(newDayGenre);
};

/**
 * [削除] 指定IDの紐付けを削除
 * @param id 紐付けID
 * @param repo DayGenresRepository
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const deleteAnniversaryDayGenre = async (
	id: number,
	repo: DayGenresRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Anniversary day_genre with ID ${id} not found.`);
	}
};

/**
 * [削除] 指定記念日IDとジャンルIDの紐付けを削除
 * @param dayId 記念日ID
 * @param genreId ジャンルID
 * @param repo DayGenresRepository
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const deleteAnniversaryDayGenreByIds = async (
	dayId: number,
	genreId: number,
	repo: DayGenresRepository,
): Promise<void> => {
	const deleted = await repo.deleteByIds(dayId, genreId);
	if (!deleted) {
		throw new NotFoundError(
			`Anniversary day_genre with day_id=${dayId} and genre_id=${genreId} not found.`,
		);
	}
};
