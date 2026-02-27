import { type Request, type Response, Router } from "express";

const router = Router();

// Fly.io のヘルスチェック用エンドポイント
router.get("/health", (_: Request, res: Response) => {
	res.json({ status: "ok" });
});

export default router;
