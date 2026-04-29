import { eq, sql } from "drizzle-orm";
import { myClubs } from "../../../db/schema/golf.js";
import type { MyClubs } from "../../../types/golf.js";

type DbType = typeof import("../../db.js").db;
type MyClubsValues = Omit<MyClubs, "id" | "created_at" | "updated_at">;

export interface MyClubsRepository {
	findAll(): Promise<MyClubs[]>;
	findById(id: number): Promise<MyClubs | undefined>;
	create(values: MyClubsValues): Promise<MyClubs>;
	update(id: number, values: MyClubsValues): Promise<MyClubs | undefined>;
	delete(id: number): Promise<boolean>;
}

export const createMyClubsRepository = (db: DbType): MyClubsRepository => ({
	/** ロフト角の昇順（未設定は末尾）で取得 */
	findAll: async () =>
		db
			.select()
			.from(myClubs)
			.orderBy(sql`${myClubs.loft_angle} ASC NULLS LAST`),

	findById: async (id) => {
		const result = await db
			.select()
			.from(myClubs)
			.where(eq(myClubs.id, id))
			.limit(1);
		return result[0];
	},

	create: async (values) => {
		const result = await db.insert(myClubs).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(myClubs)
			.set({ ...values, updated_at: new Date() })
			.where(eq(myClubs.id, id))
			.returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(myClubs)
			.where(eq(myClubs.id, id))
			.returning();
		return result.length > 0;
	},
});
