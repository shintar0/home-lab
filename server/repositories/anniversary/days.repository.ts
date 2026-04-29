import { eq } from "drizzle-orm";
import { dayGenres, days, genres } from "../../../db/schema/anniversary.js";

type Days = typeof days.$inferSelect;
type DbType = typeof import("../../db.js").db;

/** attachGenresToDays で使用するJOINクエリの戻り値型 */
export type DayGenreJoinRow = {
	day_id: number;
	genre_id: number;
	genre_name: string;
	genre_created_at: Date;
	genre_updated_at: Date;
};

/** Repository インターフェース */
export interface DaysRepository {
	findAll(): Promise<Days[]>;
	findById(id: number): Promise<Days | undefined>;
	create(values: Omit<Days, "id" | "created_at" | "updated_at">): Promise<Days>;
	update(
		id: number,
		values: Omit<Days, "id" | "created_at" | "updated_at">,
	): Promise<Days | undefined>;
	delete(id: number): Promise<boolean>;
	/** ジャンル紐付け情報をJOINして一括取得（Service内でジャンル付与に使用） */
	findAllDayGenresWithGenre(): Promise<DayGenreJoinRow[]>;
}

/** DrizzleORM を使った Repository の実装 */
export const createDaysRepository = (db: DbType): DaysRepository => ({
	findAll: async () => {
		return await db.select().from(days).orderBy(days.date);
	},

	findById: async (id) => {
		const result = await db.select().from(days).where(eq(days.id, id)).limit(1);
		return result[0] ?? undefined;
	},

	create: async (values) => {
		const result = await db.insert(days).values(values).returning();
		return result[0];
	},

	update: async (id, values) => {
		const result = await db
			.update(days)
			.set({
				date: values.date,
				name: values.name,
				end_date: values.end_date,
				repeat_type: values.repeat_type,
				event_type: values.event_type,
				memo: values.memo,
				updated_at: new Date(),
			})
			.where(eq(days.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		// 関連するジャンル紐付けを先に削除してから本体を削除
		await db.delete(dayGenres).where(eq(dayGenres.day_id, id));
		const result = await db.delete(days).where(eq(days.id, id)).returning();
		return result.length > 0;
	},

	findAllDayGenresWithGenre: async () => {
		return await db
			.select({
				day_id: dayGenres.day_id,
				genre_id: dayGenres.genre_id,
				genre_name: genres.name,
				genre_created_at: genres.created_at,
				genre_updated_at: genres.updated_at,
			})
			.from(dayGenres)
			.innerJoin(genres, eq(dayGenres.genre_id, genres.id));
	},
});
