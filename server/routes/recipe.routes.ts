import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as historiesController from "../controllers/recipe/histories.controller.js";
import * as menusController from "../controllers/recipe/menus.controller.js";
import * as recommendationController from "../controllers/recipe/recommendation.controller.js";

const router: Router = Router();

// Recommendation
router.get(
	"/recommendation",
	asyncHandler(recommendationController.getRecommendation),
);

// Menus
router.get("/menus", asyncHandler(menusController.getAllRecipeMenus));
router.get("/menus/:id", asyncHandler(menusController.getRecipeMenuById));
router.post("/menus", asyncHandler(menusController.createRecipeMenu));
router.put("/menus/:id", asyncHandler(menusController.updateRecipeMenu));
router.delete("/menus/:id", asyncHandler(menusController.deleteRecipeMenu));

// Histories
router.get(
	"/histories",
	asyncHandler(historiesController.getAllRecipeHistories),
);
router.get(
	"/histories/:id",
	asyncHandler(historiesController.getRecipeHistoryById),
);
router.post(
	"/histories",
	asyncHandler(historiesController.createRecipeHistory),
);
router.put(
	"/histories/:id",
	asyncHandler(historiesController.updateRecipeHistory),
);
router.delete(
	"/histories/:id",
	asyncHandler(historiesController.deleteRecipeHistory),
);

export default router;
