import { type Request, type Response, Router } from "express";
import authenticationRoutes from "./authentication.routes.js";
import commonRoutes from "./common.routes.js";
import golfRoutes from "./golf.routes.js";
import growthRoutes from "./growth.routes.js";
import moneyRoutes from "./money.routes.js";
import noteRoutes from "./note.routes.js";
import notifyRoutes from "./notify.routes.js";
import passwordRoutes from "./password.routes.js";
import recipeRoutes from "./recipe.routes.js";

const router = Router();

// Fly.io のヘルスチェック用エンドポイント
router.get("/health", (_: Request, res: Response) => {
	res.json({ status: "ok" });
});

router.use("/common", commonRoutes);
router.use("/golf", golfRoutes);
router.use("/growth", growthRoutes);
router.use("/money", moneyRoutes);
router.use("/notify", notifyRoutes);
router.use("/passwords", passwordRoutes);
router.use("/recipe", recipeRoutes);
router.use("/notes", noteRoutes);
router.use("/authentication", authenticationRoutes);

export default router;
