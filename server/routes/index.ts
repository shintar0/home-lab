import { Router } from "express";
import settingsRoutes from "./settings.routes.js";
import recipeMenusRoutes from "./recipe.menus.routes.js";

const router = Router();

router.use("/common/settings", settingsRoutes);
router.use("/recipe/menus", recipeMenusRoutes);

export default router;
