import { Router } from "express";
import recipeMenusRoutes from "./recipe.menus.routes.js";
import settingsRoutes from "./settings.routes.js";

const router = Router();

router.use("/common/settings", settingsRoutes);
router.use("/recipe/menus", recipeMenusRoutes);

export default router;
