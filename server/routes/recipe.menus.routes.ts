import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as recipeMenusController from "../controllers/recipe.menus.controller.js";

const router = Router();

router.get("/", asyncHandler(recipeMenusController.getAllRecipeMenus));
router.get("/:id", asyncHandler(recipeMenusController.getRecipeMenuById));
router.post("/", asyncHandler(recipeMenusController.createRecipeMenu));
router.put("/:id", asyncHandler(recipeMenusController.updateRecipeMenu));
router.delete("/:id", asyncHandler(recipeMenusController.deleteRecipeMenu));

export default router;
