import { Router } from "express";
import commonRoutes from "./common.routes.js";
import recipeRoutes from "./recipe.routes.js";

const router = Router();

router.use("/common/settings", commonRoutes);
router.use("/recipe", recipeRoutes);

export default router;
