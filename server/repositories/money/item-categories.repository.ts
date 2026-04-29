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

type DbType = typeof import("../../db.js").db;

/** ItemCategoriesRepository インターフェース */
export interface ItemCategoriesRepository {
	findAll(params: ItemCategoryQueryParams): Promise<ItemCategoryWithDetail[]>;
	findById(id: number): Promise<ItemCategories | undefined>;
	upsert(
		id: number | null,
		values: Omit<ItemCategories, "id" | "created_at" | "updated_at">,
	): Promise<ItemCategories>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った ItemCategoriesRepository の実装 */
export const createItemCategoriesRepository = (
	db: DbType,
): ItemCategoriesRepository => ({
	/** 品目カテゴリ一覧を取得（カテゴリ名・グループ名も含む） */
	findAll: async (params) => {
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
			conditions.push(
				sql`${itemCategories.category_id} = ${params.category_id}`,
			);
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
	},

	/** IDで品目カテゴリを検索 */
	findById: async (id) => {
		const result = await db
			.select()
			.from(itemCategories)
			.where(eq(itemCategories.id, id))
			.limit(1);
		return result[0] ?? undefined;
	},

	/** 品目カテゴリをupsert（IDが指定された場合は更新、なければ新規作成） */
	upsert: async (id, values) => {
		const result = await db
			.insert(itemCategories)
			.values({
				...values,
				id: id ?? undefined,
			})
			.onConflictDoUpdate({
				target: itemCategories.id,
				set: {
					...values,
					updated_at: new Date(),
				},
			})
			.returning();
		return result[0];
	},

	/** 品目カテゴリを削除 */
	delete: async (id) => {
		const result = await db
			.delete(itemCategories)
			.where(eq(itemCategories.id, id))
			.returning({ id: itemCategories.id });
		return result.length > 0;
	},
});
