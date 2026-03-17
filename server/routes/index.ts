import { Router } from "express";
import { sessionAuth } from "../middlewares/sessionAuth.js";
import anniversaryRoutes from "./anniversary.routes.js";
import authenticationRoutes from "./authentication.routes.js";
import bookmarkRoutes from "./bookmark.routes.js";
import commonRoutes from "./common.routes.js";
import golfRoutes from "./golf.routes.js";
import growthRoutes from "./growth.routes.js";
import healthRoutes from "./health.routes.js";
import homeRoutes from "./home.routes.js";
import mahjongRoutes from "./mahjong.routes.js";
import mailRoutes from "./mail.routes.js";
import mangaRoutes from "./manga.routes.js";
import moneyRoutes from "./money.routes.js";
import movieRoutes from "./movie.routes.js";
import noteRoutes from "./note.routes.js";
import notifyRoutes from "./notify.routes.js";
import passwordRoutes from "./password.routes.js";
import recipeRoutes from "./recipe.routes.js";
import spotRoutes from "./spot.routes.js";

const router = Router();

// 認証不要なルート（認証エンドポイント自体・ヘルスチェック）を先に登録
router.use("/authentication", authenticationRoutes);
router.use("/health", healthRoutes);

// notify は専用の Bearer 認証ミドルウェアを持つため sessionAuth の外に置く
router.use("/notify", notifyRoutes);

// GET 以外（CUD）のリクエストにはセッション認証を要求する
// ただしパスワード検証エンドポイントはパスワード自体が認証手段のため免除する
const SESSION_AUTH_EXEMPTED_PATHS = [
	"/common/settings-password/verify",
	"/common/super-secret-password/verify",
];
router.use((req, res, next) => {
	if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
		if (SESSION_AUTH_EXEMPTED_PATHS.some((p) => req.path === p)) {
			return next();
		}
		return sessionAuth(req, res, next);
	}
	next();
});

// 閲覧は認証不要・CUD は上のミドルウェアで保護される
router.use("/home", homeRoutes);
router.use("/common", commonRoutes);
router.use("/golf", golfRoutes);
router.use("/growth", growthRoutes);
router.use("/mahjong", mahjongRoutes);
router.use("/money", moneyRoutes);
router.use("/passwords", passwordRoutes);
router.use("/recipe", recipeRoutes);
router.use("/notes", noteRoutes);
router.use("/anniversary", anniversaryRoutes);
router.use("/spots", spotRoutes);
router.use("/bookmarks", bookmarkRoutes);
router.use("/manga", mangaRoutes);
router.use("/movie", movieRoutes);
router.use("/mail", mailRoutes);

export default router;
