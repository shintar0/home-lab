import {
	assets,
	categories,
	categoryGroups,
	monthlyMemos,
	records,
} from "../../../db/schema/money.js";

type DbType = typeof import("../../db.js").db;

/** バックアップ取得データの型 */
export type MoneyBackupData = {
	assets: (typeof assets.$inferSelect)[];
	monthly_memos: (typeof monthlyMemos.$inferSelect)[];
	records: (typeof records.$inferSelect)[];
	categories: (typeof categories.$inferSelect)[];
	category_groups: (typeof categoryGroups.$inferSelect)[];
};

export interface MoneyBackupRepository {
	fetchAllData(): Promise<MoneyBackupData>;
}

export const createMoneyBackupRepository = (
	db: DbType,
): MoneyBackupRepository => ({
	fetchAllData: async () => {
		const [
			assetsData,
			monthlyMemosData,
			recordsData,
			categoriesData,
			categoryGroupsData,
		] = await Promise.all([
			db.select().from(assets),
			db.select().from(monthlyMemos),
			db.select().from(records),
			db.select().from(categories),
			db.select().from(categoryGroups),
		]);

		return {
			assets: assetsData,
			monthly_memos: monthlyMemosData,
			records: recordsData,
			categories: categoriesData,
			category_groups: categoryGroupsData,
		};
	},
});
