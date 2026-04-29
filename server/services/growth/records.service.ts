import type { Records } from "../../../types/growth.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	FindRecordsOptions,
	RecordsRepository,
} from "../../repositories/growth/records.repository.js";

/** [一覧取得] 記録を取得（child_idでフィルタリング可能） */
export const getRecords = async (
	options: FindRecordsOptions,
	repo: RecordsRepository,
): Promise<Records[]> => {
	return await repo.findAll(options);
};

/** [個別取得] IDで記録を取得
 * @throws {NotFoundError} 記録が見つからない場合
 */
export const getRecordById = async (
	id: number,
	repo: RecordsRepository,
): Promise<Records> => {
	const record = await repo.findById(id);
	if (!record) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
	return record;
};

/** [新規作成] 記録を新規作成 */
export const createRecord = async (
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	repo: RecordsRepository,
): Promise<Records> => {
	return await repo.create(newRecord);
};

/** [更新] 記録を更新
 * @throws {NotFoundError} 記録が見つからない場合
 */
export const updateRecord = async (
	id: number,
	newRecord: Omit<Records, "id" | "created_at" | "updated_at">,
	repo: RecordsRepository,
): Promise<Records> => {
	const result = await repo.update(id, newRecord);
	if (!result) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
	return result;
};

/** [削除] 記録を削除
 * @throws {NotFoundError} 記録が見つからない場合
 */
export const deleteRecord = async (
	id: number,
	repo: RecordsRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
};
