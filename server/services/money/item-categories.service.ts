import { and, eq, sql } from "drizzle-orm";
import {
	categories,
	categoryGroups,
	itemCategories,
} from "../../../db/schema/money.js";
import type {
	ItemCategories,
	ItemCategoryQueryParams,
	ItemCategoryWithDetail,
} from "../../../types/money.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 品目カテゴリの一覧を取得（カテゴリ名なども含む）
 * @param params
 * @param db
 * @returns
 */
export const getItemCategories = async (
	params: ItemCategoryQueryParams,
	db: typeof import("../../db.js").db,
): Promise<ItemCategoryWithDetail[]> => {
	const query = db
		.select({
			item_category: itemCategories,
			category: categories,
			category_group: categoryGroups,
		})
		.from(itemCategories)
		.innerJoin(categories, eq(itemCategories.category_id, categories.id))
		.innerJoin(categoryGroups, eq(categories.group_id, categoryGroups.id));

	const conditions = [];

	// 名前での部分一致検索
	if (params.search) {
		const term = `%${params.search}%`;
		conditions.push(sql`${itemCategories.name} LIKE ${term}`);
	}
	// カテゴリIDでの絞り込み
	if (params.category_id) {
		conditions.push(sql`${itemCategories.category_id} = ${params.category_id}`);
	}

	// 絞り込み条件がある場合はWHERE句に追加
	if (conditions.length > 0) {
		query.where(and(...conditions));
	}

	// 上限件数の指定
	if (params.limit) {
		query.limit(params.limit);
	}

	const rows = await query.orderBy(itemCategories.name);

	return rows.map((row) => ({
		...row.item_category,
		category_name: row.category.name,
		category_group_name: row.category_group.name,
		category_group_type: row.category_group.type as "income" | "expense",
		category_group_color: row.category_group.color,
		category_group_material_icon_name: row.category_group.material_icon_name,
		category_group_id: row.category_group.id,
	}));
};

export const getItemCategoryById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<ItemCategories> => {
	const result = await db
		.select()
		.from(itemCategories)
		.where(eq(itemCategories.id, id))
		.limit(1);
	const itemCategory = result[0];
	if (!itemCategory) {
		throw new NotFoundError(`Item category with ID ${id} not found.`);
	}
	return itemCategory;
};

/**
 * [作成・更新] 品目カテゴリの作成または更新
 * @param id
 * @param newItemCategory
 * @param db
 * @returns
 */
export const upsertItemCategory = async (
	id: number | null,
	newItemCategory: Omit<ItemCategories, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<ItemCategories> => {
	const result = await db
		.insert(itemCategories)
		.values({
			...newItemCategory,
			id: id ?? undefined,
		})
		.onConflictDoUpdate({
			target: itemCategories.id,
			set: {
				...newItemCategory,
				updated_at: new Date(),
			},
		})
		.returning();

	return result[0];
};

export const deleteItemCategory = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(itemCategories)
		.where(eq(itemCategories.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Item category with ID ${id} not found.`);
	}
};
