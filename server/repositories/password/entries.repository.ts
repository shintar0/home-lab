import { and, eq, ilike, or } from "drizzle-orm";
import { entries } from "../../../db/schema/password.js";

type Entries = typeof entries.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** findAll の引数型 */
export type FindAllOptions = {
	q?: string;
	loginType?: "id_pw" | "social" | "other";
};

/** Repository インターフェース */
export interface EntriesRepository {
	findAll(options: FindAllOptions): Promise<Entries[]>;
	create(
		values: Omit<Entries, "id" | "created_at" | "updated_at">,
	): Promise<Entries>;
	update(
		id: number,
		values: Omit<Entries, "id" | "created_at" | "updated_at">,
	): Promise<Entries | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createEntriesRepository = (db: DbType): EntriesRepository => ({
	findAll: async ({ q, loginType }) => {
		const conditions = [];

		if (loginType) {
			conditions.push(eq(entries.login_type, loginType));
		}

		if (q) {
			conditions.push(
				or(
					ilike(entries.service_name, `%${q}%`),
					ilike(entries.url, `%${q}%`),
					ilike(entries.login_id, `%${q}%`),
				),
			);
		}

		return conditions.length > 0
			? await db
					.select()
					.from(entries)
					.where(and(...conditions))
					.orderBy(entries.created_at)
			: await db.select().from(entries).orderBy(entries.created_at);
	},

	create: async (values) => {
		const result = await db.insert(entries).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(entries)
			.set({ ...values, updated_at: new Date() })
			.where(eq(entries.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db
			.delete(entries)
			.where(eq(entries.id, id))
			.returning({ id: entries.id });
		return result.length > 0;
	},
});
