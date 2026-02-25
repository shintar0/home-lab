import { Router } from "express";
import commonRoutes from "./common.routes.js";
import golfRoutes from "./golf.routes.js";
import growthRoutes from "./growth.routes.js";
import moneyRoutes from "./money.routes.js";
import passwordRoutes from "./password.routes.js";
import recipeRoutes from "./recipe.routes.js";

const router = Router();

router.use("/common/settings", commonRoutes);
router.use("/golf", golfRoutes);
router.use("/growth", growthRoutes);
router.use("/money", moneyRoutes);
router.use("/passwords", passwordRoutes);
router.use("/recipe", recipeRoutes);

export default router;
