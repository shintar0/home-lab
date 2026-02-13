import { Router } from "express";
import recipeRoutes from "./recipe.routes.js";
import settingsRoutes from "./settings.routes.js";

const router = Router();

router.use("/common/settings", settingsRoutes);
router.use("/recipe", recipeRoutes);

export default router;
