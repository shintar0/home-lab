import { monthlyMemos } from "../../../db/schema/money.js";
import { ForbiddenError } from "../../errors/ForbiddenError.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { AssetsRepository } from "../../repositories/money/assets.repository.js";
import type { MonthlyMemosRepository } from "../../repositories/money/monthly-memos.repository.js";
import { isMonthLocked } from "./assets.service.js";

type MonthlyMemos = typeof monthlyMemos.$inferSelect;

/**
 * [一覧取得] 全月間メモを取得
 * @param startYear 取得開始年
 * @param startMonth 取得開始月
 * @param endYear 取得終了年
 * @param endMonth 取得終了月
 * @param repo MonthlyMemosRepository
 */
export const getMonthlyMemos = async (
	startYear: number,
	startMonth: number,
	endYear: number,
	endMonth: number,
	repo: MonthlyMemosRepository,
): Promise<MonthlyMemos[]> => {
	const start = startYear * 100 + startMonth;
	const end = endYear * 100 + endMonth;
	return repo.findByRange(start, end);
};

/**
 * [個別取得] IDで月間メモを取得
 */
export const getMonthlyMemoById = async (
	id: number,
	repo: MonthlyMemosRepository,
): Promise<MonthlyMemos> => {
	const memo = await repo.findById(id);
	if (!memo) {
		throw new NotFoundError(`Monthly memo with ID ${id} not found.`);
	}
	return memo;
};

/**
 * [作成・更新] 月間メモをupsert（year+monthで判定）
 */
export const upsertMonthlyMemo = async (
	newMemo: Omit<MonthlyMemos, "id" | "created_at" | "updated_at">,
	repo: MonthlyMemosRepository,
	assetsRepo: AssetsRepository,
): Promise<MonthlyMemos> => {
	if (await isMonthLocked(newMemo.year, newMemo.month, assetsRepo)) {
		throw new ForbiddenError("この月はロックされています。");
	}

	const existing = await repo.findByYearMonth(newMemo.year, newMemo.month);
	if (existing) {
		return repo.update(existing.id, newMemo);
	}
	return repo.create(newMemo);
};

/**
 * [削除] 月間メモを削除
 */
export const deleteMonthlyMemo = async (
	id: number,
	repo: MonthlyMemosRepository,
	assetsRepo: AssetsRepository,
): Promise<void> => {
	const target = await repo.findById(id);
	if (!target) {
		throw new NotFoundError(`Monthly memo with ID ${id} not found.`);
	}
	if (await isMonthLocked(target.year, target.month, assetsRepo)) {
		throw new ForbiddenError("この月はロックされています。");
	}
	await repo.delete(id);
};
