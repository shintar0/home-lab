import type { Genres } from "../../../types/anniversary.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { GenresRepository } from "../../repositories/anniversary/genres.repository.js";

/**
 * [一覧取得] 全ジャンルを取得
 * @param repo GenresRepository
 * @return 全ジャンルの配列
 */
export const getAnniversaryGenres = async (
	repo: GenresRepository,
): Promise<Genres[]> => {
	return await repo.findAll();
};

/**
 * [個別取得] IDでジャンルを取得
 * @param id ジャンルID
 * @param repo GenresRepository
 * @return ジャンル
 * @throws {NotFoundError} ジャンルが見つからない場合
 */
export const getAnniversaryGenreById = async (
	id: number,
	repo: GenresRepository,
): Promise<Genres> => {
	const genre = await repo.findById(id);
	if (!genre) {
		throw new NotFoundError(`Anniversary genre with ID ${id} not found.`);
	}
	return genre;
};

/**
 * [新規作成] ジャンルを新規作成
 * @param newGenre 新規作成するジャンルデータ
 * @param repo GenresRepository
 * @returns 作成されたジャンル
 */
export const createAnniversaryGenre = async (
	newGenre: Omit<Genres, "id" | "created_at" | "updated_at">,
	repo: GenresRepository,
): Promise<Genres> => {
	return await repo.create(newGenre);
};

/**
 * [更新] ジャンルを更新
 * @param id ジャンルID
 * @param newGenre 更新するジャンルデータ
 * @param repo GenresRepository
 * @returns 更新されたジャンル
 * @throws {NotFoundError} ジャンルが見つからない場合
 */
export const updateAnniversaryGenre = async (
	id: number,
	newGenre: Omit<Genres, "id" | "created_at" | "updated_at">,
	repo: GenresRepository,
): Promise<Genres> => {
	const updated = await repo.update(id, newGenre);
	if (!updated) {
		throw new NotFoundError(`Anniversary genre with ID ${id} not found.`);
	}
	return updated;
};

/**
 * [削除] ジャンルを削除
 * @param id ジャンルID
 * @param repo GenresRepository
 * @throws {NotFoundError} ジャンルが見つからない場合
 */
export const deleteAnniversaryGenre = async (
	id: number,
	repo: GenresRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Anniversary genre with ID ${id} not found.`);
	}
};
