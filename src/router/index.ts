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
		// トップは動画一覧へ
		{
			path: "/",
			redirect: "/movie/list",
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
