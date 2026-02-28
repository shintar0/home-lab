import { createRouter, createWebHistory } from "vue-router";
import { useAuthentication } from "../utils/useAuthentication.js";
import Authentication from "../views/Authentication.vue";
import AnniversaryHome from "../views/anniversary/Home.vue";
import AnniversaryInput from "../views/anniversary/Input.vue";
import BookmarkHome from "../views/bookmark/Home.vue";
import Documentation from "../views/Documentation.vue";
import GolfDistanceNotes from "../views/golf/DistanceNotes.vue";
import GolfHome from "../views/golf/Home.vue";
import GolfInput from "../views/golf/Input.vue";
import GolfMyClubs from "../views/golf/MyClubs.vue";
import GolfPracticeNotes from "../views/golf/PracticeNotes.vue";
import GolfScoreDetail from "../views/golf/ScoreDetail.vue";
import GolfScores from "../views/golf/Scores.vue";
import GrowthHome from "../views/growth/Home.vue";
import Home from "../views/Home.vue";
import MangaList from "../views/manga/List.vue";
import MangaUpload from "../views/manga/Upload.vue";
import MangaViewer from "../views/manga/Viewer.vue";
import MoneyAnalysis from "../views/money/Analysis.vue";
import MoneyAssets from "../views/money/Assets.vue";
import MoneyCategories from "../views/money/Categories.vue";
import MoneyHome from "../views/money/Home.vue";
import MoneyRecords from "../views/money/Records.vue";
import MovieList from "../views/movie/List.vue";
import MoviePlayer from "../views/movie/Player.vue";
import MovieUpload from "../views/movie/Upload.vue";
import NoteHome from "../views/note/Home.vue";
import PasswordHome from "../views/password/Home.vue";
import RecipeHistory from "../views/recipe/History.vue";
import RecipeHome from "../views/recipe/Home.vue";
import RecipeInput from "../views/recipe/Input.vue";
import Settings from "../views/Settings.vue";
import SpotHome from "../views/spot/Home.vue";

// vue-router の meta 型拡張
declare module "vue-router" {
	interface RouteMeta {
		/** true の場合、このルートはセッション認証が必要 */
		requiresAuthentication?: boolean;
		/** 認証ダイアログに表示する機能名 */
		featureName?: string;
	}
}

const router = createRouter({
	history: createWebHistory(),
	routes: [
		// 認証ページ（機能単位認証のゲートウェイ）
		{
			path: "/authentication",
			name: "authentication",
			component: Authentication,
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
			meta: { requiresAuthentication: true, featureName: "家計簿" },
		},
		{
			path: "/money/edit",
			name: "money-edit",
			component: MoneyRecords,
			meta: { requiresAuthentication: true, featureName: "家計簿" },
		},
		{
			path: "/money/assets",
			name: "money-assets",
			component: MoneyAssets,
			meta: { requiresAuthentication: true, featureName: "家計簿" },
		},
		{
			path: "/money/analysis",
			name: "money-analysis",
			component: MoneyAnalysis,
			meta: { requiresAuthentication: true, featureName: "家計簿" },
		},
		{
			path: "/money/categories",
			name: "money-categories",
			component: MoneyCategories,
			meta: { requiresAuthentication: true, featureName: "家計簿" },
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
		{
			path: "/golf/my-clubs",
			name: "golf-my-clubs",
			component: GolfMyClubs,
		},
		{
			path: "/golf/practice-notes",
			name: "golf-practice-notes",
			component: GolfPracticeNotes,
		},
		{
			path: "/golf/distance-notes",
			name: "golf-distance-notes",
			component: GolfDistanceNotes,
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
			meta: { requiresAuthentication: true, featureName: "パスワード管理" },
		},
		// ノート・メモ機能
		{
			path: "/note",
			name: "note",
			component: NoteHome,
		},
		// 記念日機能
		{
			path: "/anniversary",
			name: "anniversary",
			component: AnniversaryHome,
		},
		{
			path: "/anniversary/input",
			name: "anniversary-input",
			component: AnniversaryInput,
		},
		// スポット管理機能
		{
			path: "/spot",
			name: "spot",
			component: SpotHome,
		},
		// ブックマーク機能
		{
			path: "/bookmark",
			name: "bookmark",
			component: BookmarkHome,
		},
		// 漫画ビューワー機能
		{
			path: "/manga",
			name: "manga",
			component: MangaList,
		},
		{
			path: "/manga/upload",
			name: "manga-upload",
			component: MangaUpload,
		},
		{
			path: "/manga/:id",
			name: "manga-viewer",
			component: MangaViewer,
		},
		// 動画プレイヤー機能
		{
			path: "/movie",
			name: "movie",
			component: MovieList,
		},
		{
			path: "/movie/upload",
			name: "movie-upload",
			component: MovieUpload,
		},
		{
			path: "/movie/:id",
			name: "movie-player",
			component: MoviePlayer,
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
	if (to.name === "authentication") return true;

	if (to.meta.requiresAuthentication) {
		const { isAuthenticated } = useAuthentication();
		if (!isAuthenticated.value) {
			// 未認証の場合は認証ページへリダイレクト
			return {
				name: "authentication",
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
