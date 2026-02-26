import { createRouter, createWebHistory } from "vue-router";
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

const router = createRouter({
	history: createWebHistory(),
	routes: [
		// ホーム
		{
			path: "/",
			name: "home",
			component: Home,
		},
		// 家計簿機能
		{
			path: "/money",
			name: "money",
			component: MoneyHome,
		},
		{
			path: "/money/edit",
			name: "money-edit",
			component: MoneyRecords,
		},
		{
			path: "/money/assets",
			name: "money-assets",
			component: MoneyAssets,
		},
		{
			path: "/money/analysis",
			name: "money-analysis",
			component: MoneyAnalysis,
		},
		{
			path: "/money/categories",
			name: "money-categories",
			component: MoneyCategories,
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
		// パスワード管理機能
		{
			path: "/password",
			name: "password",
			component: PasswordHome,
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

export default router;
