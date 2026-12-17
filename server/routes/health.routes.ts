import { type Request, type Response, Router } from "express";

const router: Router = Router();

// ヘルスチェック用エンドポイント（/api/health で公開する）
router.get("/", (_: Request, res: Response) => {
	res.json({ status: "ok" });
});

export default router;
