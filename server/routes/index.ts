import { Router } from "express";
import { sessionAuth } from "../middlewares/sessionAuth.js";
import authenticationRoutes from "./authentication.routes.js";
import commonRoutes from "./common.routes.js";
import healthRoutes from "./health.routes.js";
import movieRoutes from "./movie.routes.js";

const router: Router = Router();

// 認証不要なルート（認証エンドポイント自体・ヘルスチェック）を先に登録
router.use("/authentication", authenticationRoutes);
router.use("/health", healthRoutes);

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
router.use("/common", commonRoutes);
router.use("/movie", movieRoutes);

export default router;
