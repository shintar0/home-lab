import { eq } from "drizzle-orm";
import { players } from "../../../db/schema/mahjong.js";

type Players = typeof players.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface PlayersRepository {
	findAll(): Promise<Players[]>;
	findById(id: number): Promise<Players | undefined>;
	create(
		values: Omit<Players, "id" | "created_at" | "updated_at">,
	): Promise<Players>;
	update(
		id: number,
		values: Omit<Players, "id" | "created_at" | "updated_at">,
	): Promise<Players | undefined>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createPlayersRepository = (db: DbType): PlayersRepository => ({
	findAll: async () => {
		return await db.select().from(players).orderBy(players.name);
	},

	findById: async (id) => {
		const result = await db
			.select()
			.from(players)
			.where(eq(players.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(players).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(players)
			.set({ ...values, updated_at: new Date() })
			.where(eq(players.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db
			.delete(players)
			.where(eq(players.id, id))
			.returning({ id: players.id });
		return result.length > 0;
	},
});
