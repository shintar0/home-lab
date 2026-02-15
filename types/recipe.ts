/**
 * ランダムおすすめメニューのレスポンス型
 */
export type RandomRecommendation = {
	menu_id: number;
	menu_name: string;
	last_ate_date: string | null;
	days_since_last_ate: number | null;
} | null;
