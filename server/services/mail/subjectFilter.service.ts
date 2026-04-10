import { asc, eq } from "drizzle-orm";
import { subjectFilters } from "../../../db/schema/mail.js";
import type { SubjectFilter } from "../../../types/mail.js";

type Db = typeof import("../../db.js").db;

/** [一覧取得] 件名フィルター一覧を取得する */
export const getSubjectFilters = async (db: Db): Promise<SubjectFilter[]> => {
	return await db
		.select()
		.from(subjectFilters)
		.orderBy(asc(subjectFilters.created_at));
};

/** [キーワード一覧取得] ブロック判定用にkeywordのみ取得する */
export const getSubjectFilterKeywords = async (db: Db): Promise<string[]> => {
	const rows = await db
		.select({ keyword: subjectFilters.keyword })
		.from(subjectFilters);
	return rows.map((r) => r.keyword);
};

/** [登録] 件名フィルターにキーワードを追加する */
export const insertSubjectFilter = async (
	db: Db,
	values: { keyword: string; memo?: string | null },
): Promise<SubjectFilter> => {
	const [inserted] = await db
		.insert(subjectFilters)
		.values({ keyword: values.keyword, memo: values.memo ?? null })
		.returning();
	return inserted;
};

/** [更新] 件名フィルターのエントリを更新する */
export const updateSubjectFilter = async (
	db: Db,
	id: number,
	values: { keyword: string; memo?: string | null },
): Promise<SubjectFilter | null> => {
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
};

/** [削除] 件名フィルターからエントリを削除する */
export const deleteSubjectFilter = async (
	db: Db,
	id: number,
): Promise<boolean> => {
	const [deleted] = await db
		.delete(subjectFilters)
		.where(eq(subjectFilters.id, id))
		.returning();
	return !!deleted;
};
