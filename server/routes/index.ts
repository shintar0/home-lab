import { Router } from "express";
import commonRoutes from "./common.routes.js";
import moneyRoutes from "./money.routes.js";
import recipeRoutes from "./recipe.routes.js";

const router = Router();

router.use("/common/settings", commonRoutes);
router.use("/money", moneyRoutes);
router.use("/recipe", recipeRoutes);

export default router;
