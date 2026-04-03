import { sql } from "drizzle-orm";
import { histories, menus } from "../../../db/schema/recipe.js";
import type { RandomRecommendation } from "../../../types/recipe.js";

/**
 * [ランダムおすすめ取得] 1ヶ月以上食べていないメニューからランダムで一つ取得
 * @param db Drizzle ORMのDBインスタンス
 * @return ランダムおすすめメニュー（候補がない場合はnull）
 */
export const getRandomRecommendation = async (
	db: typeof import("../../db.js").db,
): Promise<RandomRecommendation> => {
	const today = new Date();
	const oneMonthAgo = new Date(today);
	oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
	const oneMonthAgoStr = oneMonthAgo.toISOString().split("T")[0];

	// メニューごとの最後に食べた日を取得
	const menuLastAte = await db
		.select({
			menu_id: menus.id,
			menu_name: menus.name,
			last_ate_date: sql<string | null>`max(${histories.ate_date})`,
		})
		.from(menus)
		.leftJoin(histories, sql`${menus.id} = ${histories.menu_id}`)
		.groupBy(menus.id, menus.name);

	// 1ヶ月以上食べていないメニューをフィルタリング
	// 一度も食べていない（last_ate_date === null）も含む
	const candidates = menuLastAte.filter(
		(m) => m.last_ate_date === null || m.last_ate_date <= oneMonthAgoStr,
	);

	if (candidates.length === 0) {
		return null;
	}

	// ランダムに一つ選択
	const randomIndex = Math.floor(Math.random() * candidates.length);
	const selected = candidates[randomIndex];

	// 最後に食べてからの日数を計算
	let daysSinceLastAte: number | null = null;
	if (selected.last_ate_date) {
		const lastAteDate = new Date(selected.last_ate_date);
		const diffTime = today.getTime() - lastAteDate.getTime();
		daysSinceLastAte = Math.floor(diffTime / (1000 * 60 * 60 * 24));
	}

	return {
		menu_id: selected.menu_id,
		menu_name: selected.menu_name,
		last_ate_date: selected.last_ate_date,
		days_since_last_ate: daysSinceLastAte,
	};
};

/**
 * [複数ランダムおすすめ取得] 1ヶ月以上食べていないメニューからランダムで最大N件取得
 * 重複なしで返す
 * @param db Drizzle ORMのDBインスタンス
 * @param count 取得件数（上限）
 * @return ランダムおすすめメニューリスト（候補が少ない場合はその数だけ返す）
 */
export const getRandomRecommendations = async (
	db: typeof import("../../db.js").db,
	count: number,
): Promise<NonNullable<RandomRecommendation>[]> => {
	const today = new Date();
	const oneMonthAgo = new Date(today);
	oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
	const oneMonthAgoStr = oneMonthAgo.toISOString().split("T")[0];

	const menuLastAte = await db
		.select({
			menu_id: menus.id,
			menu_name: menus.name,
			last_ate_date: sql<string | null>`max(${histories.ate_date})`,
		})
		.from(menus)
		.leftJoin(histories, sql`${menus.id} = ${histories.menu_id}`)
		.groupBy(menus.id, menus.name);

	const candidates = menuLastAte.filter(
		(m) => m.last_ate_date === null || m.last_ate_date <= oneMonthAgoStr,
	);

	if (candidates.length === 0) {
		return [];
	}

	// Fisher-Yatesシャッフルで候補をランダムに並べ替えてから先頭N件を取得（重複なし保証）
	const shuffled = [...candidates];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}

	return shuffled.slice(0, count).map((selected) => {
		let daysSinceLastAte: number | null = null;
		if (selected.last_ate_date) {
			const lastAteDate = new Date(selected.last_ate_date);
			const diffTime = today.getTime() - lastAteDate.getTime();
			daysSinceLastAte = Math.floor(diffTime / (1000 * 60 * 60 * 24));
		}
		return {
			menu_id: selected.menu_id,
			menu_name: selected.menu_name,
			last_ate_date: selected.last_ate_date,
			days_since_last_ate: daysSinceLastAte,
		};
	});
};
