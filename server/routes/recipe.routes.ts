import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as historiesController from "../controllers/recipe/histories.controller.js";
import * as menusController from "../controllers/recipe/menus.controller.js";
import * as recommendationController from "../controllers/recipe/recommendation.controller.js";
import * as storesController from "../controllers/recipe/stores.controller.js";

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

// Stores
router.get("/stores", asyncHandler(storesController.getAllRecipeStores));
router.get("/stores/:id", asyncHandler(storesController.getRecipeStoreById));
router.post("/stores", asyncHandler(storesController.createRecipeStore));
router.put("/stores/:id", asyncHandler(storesController.updateRecipeStore));
router.delete("/stores/:id", asyncHandler(storesController.deleteRecipeStore));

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
