import { sql } from "drizzle-orm";
import { histories, menus } from "../../../db/schema/recipe.js";

type DbType = typeof import("../../db.js").db;

/** メニューごとの最後に食べた日情報 */
export type MenuLastAteRow = {
	menu_id: number;
	menu_name: string;
	last_ate_date: string | null;
};

/** Repository インターフェース */
export interface RecommendationRepository {
	findMenuLastAteDates(): Promise<MenuLastAteRow[]>;
}

/** DrizzleORM を使った Repository の実装 */
export const createRecommendationRepository = (
	db: DbType,
): RecommendationRepository => ({
	findMenuLastAteDates: async () => {
		// メニューごとの最後に食べた日を LEFT JOIN で取得
		return await db
			.select({
				menu_id: menus.id,
				menu_name: menus.name,
				last_ate_date: sql<string | null>`max(${histories.ate_date})`,
			})
			.from(menus)
			.leftJoin(histories, sql`${menus.id} = ${histories.menu_id}`)
			.groupBy(menus.id, menus.name);
	},
});
