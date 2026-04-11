import { createRouter, createWebHistory } from "vue-router";
import { useAuthentication } from "../utils/useAuthentication.js";

const router = createRouter({
	history: createWebHistory(),
	routes: [
		// 認証ページ（サイトゲートウェイ）
		{
			path: "/authentication",
			name: "authentication",
			component: () => import("../views/Authentication.vue"),
		},
		// 初回パスキーセットアップページ
		{
			path: "/setup",
			name: "setup",
			component: () => import("../views/SetupPasskey.vue"),
		},
		// ホーム
		{
			path: "/",
			name: "home",
			component: () => import("../views/Home.vue"),
		},
		// 家計簿機能
		{
			path: "/money",
			name: "money",
			component: () => import("../views/money/Hub.vue"),
		},
		{
			path: "/money/edit",
			name: "money-edit",
			component: () => import("../views/money/Records.vue"),
		},
		{
			path: "/money/assets",
			name: "money-assets",
			component: () => import("../views/money/Assets.vue"),
		},
		{
			path: "/money/analysis",
			name: "money-analysis",
			component: () => import("../views/money/Analysis.vue"),
		},
		{
			path: "/money/categories",
			name: "money-categories",
			component: () => import("../views/money/Categories.vue"),
		},
		// 麻雀スコア管理機能
		{
			path: "/mahjong",
			name: "mahjong",
			component: () => import("../views/mahjong/Hub.vue"),
		},
		{
			path: "/mahjong/players",
			name: "mahjong-players",
			component: () => import("../views/mahjong/Players.vue"),
		},
		{
			path: "/mahjong/input",
			name: "mahjong-input",
			component: () => import("../views/mahjong/Input.vue"),
		},
		{
			path: "/mahjong/input/:id",
			name: "mahjong-input-edit",
			component: () => import("../views/mahjong/Input.vue"),
		},
		{
			path: "/mahjong/:id",
			name: "mahjong-detail",
			component: () => import("../views/mahjong/Detail.vue"),
		},
		// ゴルフスコア管理機能
		{
			path: "/golf",
			name: "golf",
			component: () => import("../views/golf/Hub.vue"),
		},
		{
			path: "/golf/input",
			name: "golf-input",
			component: () => import("../views/golf/Input.vue"),
		},
		{
			path: "/golf/map",
			name: "golf-map",
			component: () => import("../views/golf/Map.vue"),
		},
		{
			path: "/golf/scores",
			name: "golf-scores",
			component: () => import("../views/golf/Scores.vue"),
		},
		{
			path: "/golf/scores/:id",
			name: "golf-score-detail",
			component: () => import("../views/golf/ScoreDetail.vue"),
		},
		{
			path: "/golf/my-clubs",
			name: "golf-my-clubs",
			component: () => import("../views/golf/MyClubs.vue"),
		},
		{
			path: "/golf/companions",
			name: "golf-companions",
			component: () => import("../views/golf/Companions.vue"),
		},
		{
			path: "/golf/analytics",
			name: "golf-analytics",
			component: () => import("../views/golf/Analytics.vue"),
		},
		{
			path: "/golf/achievements",
			name: "golf-achievements",
			component: () => import("../views/golf/Achievements.vue"),
		},
		// 子供の成長記録機能
		{
			path: "/growth",
			name: "growth",
			component: () => import("../views/growth/Hub.vue"),
		},
		{
			path: "/growth/children",
			name: "growth-children",
			component: () => import("../views/growth/Children.vue"),
		},
		{
			// 動的ルートは静的ルートより後に置く
			path: "/growth/:id",
			name: "growth-detail",
			component: () => import("../views/growth/Detail.vue"),
		},
		// レシピ・献立管理機能
		{
			path: "/recipe",
			name: "recipe",
			component: () => import("../views/recipe/Hub.vue"),
		},
		{
			path: "/recipe/input",
			name: "recipe-input",
			component: () => import("../views/recipe/Input.vue"),
		},
		{
			path: "/recipe/history",
			name: "recipe-history",
			component: () => import("../views/recipe/History.vue"),
		},
		// パスワード管理機能
		{
			path: "/password",
			name: "password",
			component: () => import("../views/password/Main.vue"),
		},
		// 記念日機能
		{
			path: "/anniversary",
			name: "anniversary",
			component: () => import("../views/anniversary/Top.vue"),
		},
		{
			path: "/anniversary/input",
			name: "anniversary-input",
			component: () => import("../views/anniversary/Input.vue"),
		},
		// スポット管理機能
		{
			path: "/spot",
			name: "spot",
			component: () => import("../views/spot/Main.vue"),
		},
		{
			path: "/spot/coloring",
			name: "spot-coloring",
			component: () => import("../views/spot/Coloring.vue"),
		},
		// チェーン店管理機能
		{
			path: "/chain",
			name: "chain",
			component: () => import("../views/chain/Hub.vue"),
		},
		{
			path: "/chain/list",
			name: "chain-list",
			component: () => import("../views/chain/List.vue"),
		},
		{
			path: "/chain/add",
			name: "chain-add",
			component: () => import("../views/chain/Add.vue"),
		},
		// ブックマーク機能
		{
			path: "/bookmark",
			name: "bookmark",
			component: () => import("../views/bookmark/Hub.vue"),
		},
		{
			path: "/bookmark/list",
			name: "bookmark-list",
			component: () => import("../views/bookmark/Main.vue"),
		},
		{
			path: "/bookmark/add",
			name: "bookmark-add",
			component: () => import("../views/bookmark/Add.vue"),
		},
		{
			path: "/bookmark/tags",
			name: "bookmark-tags",
			component: () => import("../views/bookmark/Tags.vue"),
		},
		// Web Share Target（SafariなどのOS共有シートから起動するハンドラー）
		{
			path: "/share-handler",
			name: "share-handler",
			component: () => import("../views/bookmark/ShareHandler.vue"),
		},
		// 漫画ビューワー機能
		{
			path: "/manga",
			name: "manga",
			component: () => import("../views/manga/Hub.vue"),
		},
		{
			path: "/manga/list",
			name: "manga-list",
			component: () => import("../views/manga/List.vue"),
		},
		{
			path: "/manga/upload",
			name: "manga-upload",
			component: () => import("../views/manga/Upload.vue"),
		},
		{
			path: "/manga/tags",
			name: "manga-tags",
			component: () => import("../views/manga/Tags.vue"),
		},
		{
			path: "/manga/books",
			name: "manga-books",
			component: () => import("../views/manga/Books.vue"),
		},
		{
			path: "/manga/:id",
			name: "manga-viewer",
			component: () => import("../views/manga/Viewer.vue"),
		},
		// 動画プレイヤー機能
		{
			path: "/movie",
			name: "movie",
			component: () => import("../views/movie/Hub.vue"),
		},
		{
			path: "/movie/list",
			name: "movie-list",
			component: () => import("../views/movie/List.vue"),
		},
		{
			path: "/movie/upload",
			name: "movie-upload",
			component: () => import("../views/movie/Upload.vue"),
		},
		{
			path: "/movie/tags",
			name: "movie-tags",
			component: () => import("../views/movie/Tags.vue"),
		},
		{
			path: "/movie/:id",
			name: "movie-player",
			component: () => import("../views/movie/Player.vue"),
		},
		// カラオケ曲管理機能
		{
			path: "/karaoke",
			name: "karaoke",
			component: () => import("../views/karaoke/Hub.vue"),
		},
		{
			path: "/karaoke/list",
			name: "karaoke-list",
			component: () => import("../views/karaoke/List.vue"),
		},
		{
			path: "/karaoke/add",
			name: "karaoke-add",
			component: () => import("../views/karaoke/Add.vue"),
		},
		{
			path: "/karaoke/situations",
			name: "karaoke-situations",
			component: () => import("../views/karaoke/Situations.vue"),
		},
		// ドキュメント
		{
			path: "/documentation",
			name: "documentation",
			component: () => import("../views/Documentation.vue"),
		},
		// 設定
		{
			path: "/settings",
			name: "settings",
			component: () => import("../views/Settings.vue"),
		},
		// メール通知設定
		{
			path: "/mail",
			name: "mail",
			component: () => import("../views/mail/Hub.vue"),
		},
		{
			path: "/mail/blacklist",
			name: "mail-blacklist",
			component: () => import("../views/mail/Blacklist.vue"),
		},
		{
			path: "/mail/subject-filter",
			name: "mail-subject-filter",
			component: () => import("../views/mail/SubjectFilter.vue"),
		},
	],
});

// サイト全体の認証ガード：未認証の場合はすべてのページで認証画面へリダイレクト
router.beforeEach((to) => {
	// 認証ページ・初回セットアップページはチェック不要
	if (to.name === "authentication" || to.name === "setup") return true;

	const { isAuthenticated } = useAuthentication();
	if (!isAuthenticated.value) {
		return {
			name: "authentication",
			query: { redirect: to.fullPath },
		};
	}

	return true;
});

export default router;
