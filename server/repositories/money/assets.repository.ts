import { and, between, eq, sql } from "drizzle-orm";
import { assets } from "../../../db/schema/money.js";

type Assets = typeof assets.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** AssetsRepository インターフェース */
export interface AssetsRepository {
	findByYearMonthRange(
		startYear: number,
		startMonth: number,
		endYear: number,
		endMonth: number,
	): Promise<Assets[]>;
	findById(id: number): Promise<Assets | undefined>;
	findByYearMonth(year: number, month: number): Promise<Assets | undefined>;
	create(
		values: Omit<Assets, "id" | "created_at" | "updated_at">,
	): Promise<Assets>;
	update(
		id: number,
		values: Partial<Omit<Assets, "id" | "created_at">>,
	): Promise<Assets | undefined>;
	delete(id: number): Promise<boolean>;
	isMonthLocked(year: number, month: number): Promise<boolean>;
}

/** DrizzleORM を使った AssetsRepository の実装 */
export const createAssetsRepository = (db: DbType): AssetsRepository => ({
	/** 年月範囲で資産を検索 */
	findByYearMonthRange: async (startYear, startMonth, endYear, endMonth) => {
		const start = startYear * 100 + startMonth;
		const end = endYear * 100 + endMonth;
		return await db
			.select()
			.from(assets)
			.where(between(sql`${assets.year} * 100 + ${assets.month}`, start, end));
	},

	/** IDで資産を検索 */
	findById: async (id) => {
		const result = await db
			.select()
			.from(assets)
			.where(eq(assets.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	/** 年月で資産を検索 */
	findByYearMonth: async (year, month) => {
		const result = await db
			.select()
			.from(assets)
			.where(and(eq(assets.year, year), eq(assets.month, month)))
			.limit(1);
		return result[0] ?? undefined;
	},

	/** 資産を新規作成 */
	create: async (values) => {
		const result = await db.insert(assets).values(values).returning();
		return result[0];
	},

	/** 資産を更新 */
	update: async (id, values) => {
		const result = await db
			.update(assets)
			.set({ ...values, updated_at: new Date() })
			.where(eq(assets.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	/** 資産を削除 */
	delete: async (id) => {
		const result = await db
			.delete(assets)
			.where(eq(assets.id, id))
			.returning({ id: assets.id });
		return result.length > 0;
	},

	/** 指定年月がロックされているか確認 */
	isMonthLocked: async (year, month) => {
		const result = await db
			.select({ locked: assets.locked })
			.from(assets)
			.where(and(eq(assets.year, year), eq(assets.month, month)))
			.limit(1);
		return result.length > 0 && result[0].locked === 1;
	},
});
