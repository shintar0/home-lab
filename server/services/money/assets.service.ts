import type { Assets } from "../../../types/money.js";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { AssetsRepository } from "../../repositories/money/assets.repository.js";

/** [一覧取得] 年月範囲で資産を取得 */
export const getAssets = async (
	startYear: number,
	startMonth: number,
	endYear: number,
	endMonth: number,
	repo: AssetsRepository,
): Promise<Assets[]> => {
	return await repo.findByYearMonthRange(
		startYear,
		startMonth,
		endYear,
		endMonth,
	);
};

/** [個別取得] IDで資産を取得 */
export const getAssetById = async (
	id: number,
	repo: AssetsRepository,
): Promise<Assets> => {
	const asset = await repo.findById(id);
	if (!asset) {
		throw new NotFoundError(`Asset with ID ${id} not found.`);
	}
	return asset;
};

/** [作成・更新] 資産をupsert（year+monthで判定） */
export const upsertAsset = async (
	newAsset: Omit<Assets, "id" | "created_at" | "updated_at">,
	repo: AssetsRepository,
): Promise<Assets> => {
	const existing = await repo.findByYearMonth(newAsset.year, newAsset.month);

	if (existing) {
		if (existing.locked === 1) {
			throw new ForbiddenError("この月はロックされています。");
		}
		const result = await repo.update(existing.id, newAsset);
		if (!result) {
			throw new NotFoundError(
				`Asset for ${newAsset.year}-${newAsset.month} not found during update.`,
			);
		}
		return result;
	}

	return await repo.create(newAsset);
};

/** [削除] 資産を削除 */
export const deleteAsset = async (
	id: number,
	repo: AssetsRepository,
): Promise<void> => {
	const target = await repo.findById(id);
	if (!target) {
		throw new NotFoundError(`Asset with ID ${id} not found.`);
	}
	if (target.locked === 1) {
		throw new ForbiddenError("この月はロックされています。");
	}
	await repo.delete(id);
};

/** [ロック確認] 指定年月がロックされているか確認 */
export const isMonthLocked = async (
	year: number,
	month: number,
	repo: AssetsRepository,
): Promise<boolean> => {
	return await repo.isMonthLocked(year, month);
};

/** [ロック切り替え] 指定年月のロック状態を切り替える */
export const lockMonth = async (
	year: number,
	month: number,
	locked: number,
	repo: AssetsRepository,
): Promise<Assets> => {
	const existing = await repo.findByYearMonth(year, month);

	if (existing) {
		const result = await repo.update(existing.id, { locked });
		if (!result) {
			throw new NotFoundError(
				`Asset for ${year}-${month} not found during lock update.`,
			);
		}
		return result;
	}

	return await repo.create({
		year,
		month,
		cash: 0,
		investment: 0,
		points: 0,
		locked,
	});
};
