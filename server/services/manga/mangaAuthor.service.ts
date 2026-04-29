import type { MangaAuthor } from "../../../types/manga.js";
import type { MangaAuthorCreateInput } from "../../../validations/manga/author.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaAuthorRepository } from "../../repositories/manga/mangaAuthor.repository.js";

/**
 * [一覧取得] 作者一覧を名前順で取得
 * @param repo MangaAuthorRepository
 * @returns 作者の配列
 */
export const getMangaAuthors = async (
	repo: MangaAuthorRepository,
): Promise<MangaAuthor[]> => {
	return repo.findAll();
};

/**
 * [新規作成] 作者を新規作成
 * @param body リクエストボディ
 * @param repo MangaAuthorRepository
 * @returns 作成された作者
 */
export const createMangaAuthor = async (
	body: MangaAuthorCreateInput,
	repo: MangaAuthorRepository,
): Promise<MangaAuthor> => {
	return repo.create({ name: body.name });
};

/**
 * [削除] 作者を削除
 * @param id 作者ID
 * @param repo MangaAuthorRepository
 * @throws {NotFoundError} 作者が見つからない場合
 */
export const deleteMangaAuthor = async (
	id: number,
	repo: MangaAuthorRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Author with ID ${id} not found.`);
	}
};
