import type { MangaMangaTag, MangaTag } from "../../../types/manga.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaTagRepository } from "../../repositories/manga/mangaTag.repository.js";

/**
 * [一覧取得] 表示モードに対応する漫画に付いたタグのみを名前順で取得
 * @param hidden true のとき隠し漫画のタグのみ返す
 * @param superSecret true のときスーパーシークレット漫画のタグのみ返す
 * @param repo MangaTagRepository
 * @returns タグの配列
 */
export const getMangaTags = async (
	hidden: boolean,
	superSecret: boolean,
	repo: MangaTagRepository,
): Promise<MangaTag[]> => {
	return repo.findByVisibility(hidden, superSecret);
};

/**
 * [新規作成] 漫画タグを新規作成
 * @param name タグ名
 * @param repo MangaTagRepository
 * @returns 作成されたタグ
 */
export const createMangaTag = async (
	name: string,
	repo: MangaTagRepository,
): Promise<MangaTag> => {
	return repo.create(name);
};

/**
 * [削除] 漫画タグを削除（関連する manga_tags も cascade で削除される）
 * @param id タグID
 * @param repo MangaTagRepository
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteMangaTag = async (
	id: number,
	repo: MangaTagRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Manga tag with ID ${id} not found.`);
	}
};

/**
 * [漫画別取得] 指定漫画IDのタグ一覧を取得
 * @param mangaId 漫画ID
 * @param repo MangaTagRepository
 * @returns タグの配列
 */
export const getTagsByMangaId = async (
	mangaId: number,
	repo: MangaTagRepository,
): Promise<MangaTag[]> => {
	return repo.findTagsByMangaId(mangaId);
};

/**
 * [タグ付け] 漫画にタグを付ける（既に付いている場合はそのまま返す）
 * @param mangaId 漫画ID
 * @param tagId タグID
 * @param repo MangaTagRepository
 * @returns 作成またはすでに存在する紐付けレコード
 */
export const attachTagToManga = async (
	mangaId: number,
	tagId: number,
	repo: MangaTagRepository,
): Promise<MangaMangaTag> => {
	const existing = await repo.findAttachment(mangaId, tagId);
	if (existing) {
		return existing;
	}
	return repo.attachTag(mangaId, tagId);
};

/**
 * [タグ外し] 漫画からタグを外す
 * @param mangaId 漫画ID
 * @param tagId タグID
 * @param repo MangaTagRepository
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromManga = async (
	mangaId: number,
	tagId: number,
	repo: MangaTagRepository,
): Promise<void> => {
	const deleted = await repo.detachTag(mangaId, tagId);
	if (!deleted) {
		throw new NotFoundError(
			`Manga tag relation manga_id=${mangaId} tag_id=${tagId} not found.`,
		);
	}
};
