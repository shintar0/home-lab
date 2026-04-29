import type { MangaCircle } from "../../../types/manga.js";
import type { MangaCircleCreateInput } from "../../../validations/manga/circle.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaCircleRepository } from "../../repositories/manga/mangaCircle.repository.js";

/**
 * [一覧取得] サークル一覧を名前順で取得
 * @param repo MangaCircleRepository
 * @returns サークルの配列
 */
export const getMangaCircles = async (
	repo: MangaCircleRepository,
): Promise<MangaCircle[]> => {
	return repo.findAll();
};

/**
 * [新規作成] サークルを新規作成
 * @param body リクエストボディ
 * @param repo MangaCircleRepository
 * @returns 作成されたサークル
 */
export const createMangaCircle = async (
	body: MangaCircleCreateInput,
	repo: MangaCircleRepository,
): Promise<MangaCircle> => {
	return repo.create({ name: body.name });
};

/**
 * [削除] サークルを削除
 * @param id サークルID
 * @param repo MangaCircleRepository
 * @throws {NotFoundError} サークルが見つからない場合
 */
export const deleteMangaCircle = async (
	id: number,
	repo: MangaCircleRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Circle with ID ${id} not found.`);
	}
};
