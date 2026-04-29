import { asc, eq } from "drizzle-orm";
import { subjectFilters } from "../../../db/schema/mail.js";
import type { SubjectFilter } from "../../../types/mail.js";

type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface SubjectFilterRepository {
	findAll(): Promise<SubjectFilter[]>;
	findAllKeywords(): Promise<string[]>;
	create(values: {
		keyword: string;
		memo?: string | null;
	}): Promise<SubjectFilter>;
	update(
		id: number,
		values: { keyword: string; memo?: string | null },
	): Promise<SubjectFilter | null>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createSubjectFilterRepository = (
	db: DbType,
): SubjectFilterRepository => ({
	/** [一覧取得] 件名フィルター一覧を作成日昇順で取得する */
	findAll: async () => {
		return await db
			.select()
			.from(subjectFilters)
			.orderBy(asc(subjectFilters.created_at));
	},

	/** [キーワード一覧取得] ブロック判定用にkeywordのみ取得する */
	findAllKeywords: async () => {
		const rows = await db
			.select({ keyword: subjectFilters.keyword })
			.from(subjectFilters);
		return rows.map((r) => r.keyword);
	},

	/** [登録] 件名フィルターにキーワードを追加する */
	create: async (values) => {
		const [inserted] = await db
			.insert(subjectFilters)
			.values({ keyword: values.keyword, memo: values.memo ?? null })
			.returning();
		return inserted;
	},

	/** [更新] 件名フィルターのエントリを更新する */
	update: async (id, values) => {
		const [updated] = await db
			.update(subjectFilters)
			.set({
				keyword: values.keyword,
				memo: values.memo ?? null,
				updated_at: new Date(),
			})
			.where(eq(subjectFilters.id, id))
			.returning();
		return updated ?? null;
	},

	/** [削除] 件名フィルターからエントリを削除する */
	delete: async (id) => {
		const [deleted] = await db
			.delete(subjectFilters)
			.where(eq(subjectFilters.id, id))
			.returning();
		return !!deleted;
	},
});
