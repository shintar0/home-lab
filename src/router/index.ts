import { createRouter, createWebHistory } from "vue-router";
import { useVault } from "../utils/useVault.js";
import Documentation from "../views/Documentation.vue";
import GolfHome from "../views/golf/Home.vue";
import GolfInput from "../views/golf/Input.vue";
import GolfScoreDetail from "../views/golf/ScoreDetail.vue";
import GolfScores from "../views/golf/Scores.vue";
import GrowthHome from "../views/growth/Home.vue";
import Home from "../views/Home.vue";
import MoneyAnalysis from "../views/money/Analysis.vue";
import MoneyAssets from "../views/money/Assets.vue";
import MoneyCategories from "../views/money/Categories.vue";
import MoneyHome from "../views/money/Home.vue";
import MoneyRecords from "../views/money/Records.vue";
import NoteHome from "../views/note/Home.vue";
import PasswordHome from "../views/password/Home.vue";
import RecipeHistory from "../views/recipe/History.vue";
import RecipeHome from "../views/recipe/Home.vue";
import RecipeInput from "../views/recipe/Input.vue";
import Settings from "../views/Settings.vue";
import Vault from "../views/Vault.vue";

// vue-router の meta 型拡張
declare module "vue-router" {
	interface RouteMeta {
		/** true の場合、このルートはセッション認証が必要 */
		requiresVault?: boolean;
		/** 認証ダイアログに表示する機能名 */
		featureName?: string;
	}
}

const router = createRouter({
	history: createWebHistory(),
	routes: [
		// 認証ページ（機能単位認証のゲートウェイ）
		{
			path: "/vault",
			name: "vault",
			component: Vault,
		},
		// ホーム
		{
			path: "/",
			name: "home",
			component: Home,
		},
		// 家計簿機能（認証必須）
		{
			path: "/money",
			name: "money",
			component: MoneyHome,
			meta: { requiresVault: true, featureName: "家計簿" },
		},
		{
			path: "/money/edit",
			name: "money-edit",
			component: MoneyRecords,
			meta: { requiresVault: true, featureName: "家計簿" },
		},
		{
			path: "/money/assets",
			name: "money-assets",
			component: MoneyAssets,
			meta: { requiresVault: true, featureName: "家計簿" },
		},
		{
			path: "/money/analysis",
			name: "money-analysis",
			component: MoneyAnalysis,
			meta: { requiresVault: true, featureName: "家計簿" },
		},
		{
			path: "/money/categories",
			name: "money-categories",
			component: MoneyCategories,
			meta: { requiresVault: true, featureName: "家計簿" },
		},
		// ゴルフスコア管理機能
		{
			path: "/golf",
			name: "golf",
			component: GolfHome,
		},
		{
			path: "/golf/input",
			name: "golf-input",
			component: GolfInput,
		},
		{
			path: "/golf/scores",
			name: "golf-scores",
			component: GolfScores,
		},
		{
			path: "/golf/scores/:id",
			name: "golf-score-detail",
			component: GolfScoreDetail,
		},
		// 子供の成長記録機能
		{
			path: "/growth",
			name: "growth",
			component: GrowthHome,
		},
		// レシピ・献立管理機能
		{
			path: "/recipe",
			name: "recipe",
			component: RecipeHome,
		},
		{
			path: "/recipe/input",
			name: "recipe-input",
			component: RecipeInput,
		},
		{
			path: "/recipe/history",
			name: "recipe-history",
			component: RecipeHistory,
		},
		// パスワード管理機能（認証必須）
		{
			path: "/password",
			name: "password",
			component: PasswordHome,
			meta: { requiresVault: true, featureName: "パスワード管理" },
		},
		// ノート・メモ機能
		{
			path: "/note",
			name: "note",
			component: NoteHome,
		},
		// ドキュメント
		{
			path: "/documentation",
			name: "documentation",
			component: Documentation,
		},
		// 設定
		{
			path: "/settings",
			name: "settings",
			component: Settings,
		},
	],
});

// 認証が必要なルートへのアクセスを制御するナビゲーションガード
router.beforeEach((to) => {
	// 認証ページ自体はチェック不要
	if (to.name === "vault") return true;

	if (to.meta.requiresVault) {
		const { isAuthenticated } = useVault();
		if (!isAuthenticated.value) {
			// 未認証の場合は認証ページへリダイレクト
			return {
				name: "vault",
				query: {
					redirect: to.fullPath,
					feature: to.meta.featureName ?? "この機能",
				},
			};
		}
	}

	return true;
});

export default router;
