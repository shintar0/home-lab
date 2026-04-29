import type { MoneyRecords } from "../../../types/money.js";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { AssetsRepository } from "../../repositories/money/assets.repository.js";
import type { RecordsRepository } from "../../repositories/money/records.repository.js";
import { isMonthLocked } from "./assets.service.js";

/** [一覧取得] 全レコードを取得 */
export const getRecords = async (
	startYear: number,
	startMonth: number,
	endYear: number,
	endMonth: number,
	repo: RecordsRepository,
): Promise<MoneyRecords[]> => {
	const start = startYear * 100 + startMonth;
	const end = endYear * 100 + endMonth;
	return await repo.findByRange(start, end);
};

/** [個別取得] IDでレコードを取得 */
export const getRecordById = async (
	id: number,
	repo: RecordsRepository,
): Promise<MoneyRecords> => {
	const record = await repo.findById(id);
	if (!record) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
	return record;
};

/** [作成・更新] レコードをupsert（year+month+category_idで判定） */
export const upsertRecord = async (
	newRecord: Omit<MoneyRecords, "id" | "created_at" | "updated_at">,
	repo: RecordsRepository,
	assetsRepo: AssetsRepository,
): Promise<MoneyRecords> => {
	// ロックされている月は更新不可
	if (await isMonthLocked(newRecord.year, newRecord.month, assetsRepo)) {
		throw new ForbiddenError("この月はロックされています。");
	}

	const existing = await repo.findByCriteria(
		newRecord.year,
		newRecord.month,
		newRecord.category_id,
	);

	if (existing) {
		// 更新
		return await repo.update(existing.id, newRecord);
	}

	// 新規作成
	return await repo.create(newRecord);
};

/** [削除] レコードを削除 */
export const deleteRecord = async (
	id: number,
	repo: RecordsRepository,
	assetsRepo: AssetsRepository,
): Promise<void> => {
	// 削除前にロック確認
	const target = await repo.findById(id);
	if (!target) {
		throw new NotFoundError(`Record with ID ${id} not found.`);
	}
	if (await isMonthLocked(target.year, target.month, assetsRepo)) {
		throw new ForbiddenError("この月はロックされています。");
	}
	await repo.delete(id);
};
