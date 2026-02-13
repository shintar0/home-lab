import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as recipeMenusController from "../controllers/recipe.menus.controller.js";

const router = Router();

router.get("/menus", asyncHandler(recipeMenusController.getAllRecipeMenus));
router.get("/menus/:id", asyncHandler(recipeMenusController.getRecipeMenuById));
router.post("/menus", asyncHandler(recipeMenusController.createRecipeMenu));
router.put("/menus/:id", asyncHandler(recipeMenusController.updateRecipeMenu));
router.delete(
	"/menus/:id",
	asyncHandler(recipeMenusController.deleteRecipeMenu),
);

export default router;
