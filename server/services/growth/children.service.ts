import { eq } from "drizzle-orm";
import type { Children } from "../../../db/schema/growth.js";
import { children } from "../../../db/schema/growth.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全子供を取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全子供の配列
 */
export const getChildren = async (
	db: typeof import("../../db").db,
): Promise<Children[]> => {
	return await db.select().from(children);
};

/**
 * [個別取得] IDで子供を取得
 * @param id 子供ID
 * @param db Drizzle ORMのDBインスタンス
 * @return 子供
 * @throws {NotFoundError} 子供が見つからない場合
 */
export const getChildById = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<Children> => {
	const result = await db
		.select()
		.from(children)
		.where(eq(children.id, id))
		.limit(1);
	const child = result[0];
	if (!child) {
		throw new NotFoundError(`Child with ID ${id} not found.`);
	}
	return child;
};

/**
 * [新規作成] 子供を新規作成
 * @param newChild 新規作成する子供データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された子供
 */
export const createChild = async (
	newChild: Omit<Children, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Children> => {
	const result = await db.insert(children).values(newChild).returning();
	return result[0];
};

/**
 * [更新] 子供を更新
 * @param id 子供ID
 * @param newChild 更新する子供データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された子供
 */
export const updateChild = async (
	id: number,
	newChild: Omit<Children, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db").db,
): Promise<Children> => {
	const result = await db
		.update(children)
		.set({
			name: newChild.name,
			birth_date: newChild.birth_date,
			updated_at: new Date(),
		})
		.where(eq(children.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Child with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 子供を削除
 * @param id 子供ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 子供が見つからない場合
 */
export const deleteChild = async (
	id: number,
	db: typeof import("../../db").db,
): Promise<void> => {
	const result = await db
		.delete(children)
		.where(eq(children.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Child with ID ${id} not found.`);
	}
};
