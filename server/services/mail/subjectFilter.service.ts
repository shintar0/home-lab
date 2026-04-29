import type { SubjectFilter } from "../../../types/mail.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { SubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";

/** [一覧取得] 件名フィルター一覧を取得する */
export const getSubjectFilters = async (
	repo: SubjectFilterRepository,
): Promise<SubjectFilter[]> => {
	return await repo.findAll();
};

/** [キーワード一覧取得] ブロック判定用にkeywordのみ取得する */
export const getSubjectFilterKeywords = async (
	repo: SubjectFilterRepository,
): Promise<string[]> => {
	return await repo.findAllKeywords();
};

/** [登録] 件名フィルターにキーワードを追加する */
export const insertSubjectFilter = async (
	repo: SubjectFilterRepository,
	values: { keyword: string; memo?: string | null },
): Promise<SubjectFilter> => {
	return await repo.create(values);
};

/** [更新] 件名フィルターのエントリを更新する
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const updateSubjectFilter = async (
	repo: SubjectFilterRepository,
	id: number,
	values: { keyword: string; memo?: string | null },
): Promise<SubjectFilter> => {
	const result = await repo.update(id, values);
	if (!result) {
		throw new NotFoundError(`Subject filter entry with ID ${id} not found.`);
	}
	return result;
};

/** [削除] 件名フィルターからエントリを削除する
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const deleteSubjectFilter = async (
	repo: SubjectFilterRepository,
	id: number,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Subject filter entry with ID ${id} not found.`);
	}
};
