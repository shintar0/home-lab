import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as recipeMenusController from "../controllers/recipe.menus.controller.js";
import * as recipeStoresController from "../controllers/recipe.stores.controller.js";

const router = Router();

router.get("/menus", asyncHandler(recipeMenusController.getAllRecipeMenus));
router.get("/menus/:id", asyncHandler(recipeMenusController.getRecipeMenuById));
router.post("/menus", asyncHandler(recipeMenusController.createRecipeMenu));
router.put("/menus/:id", asyncHandler(recipeMenusController.updateRecipeMenu));
router.delete(
	"/menus/:id",
	asyncHandler(recipeMenusController.deleteRecipeMenu),
);

router.get("/stores", asyncHandler(recipeStoresController.getAllRecipeStores));
router.get(
	"/stores/:id",
	asyncHandler(recipeStoresController.getRecipeStoreById),
);
router.post("/stores", asyncHandler(recipeStoresController.createRecipeStore));
router.put(
	"/stores/:id",
	asyncHandler(recipeStoresController.updateRecipeStore),
);
router.delete(
	"/stores/:id",
	asyncHandler(recipeStoresController.deleteRecipeStore),
);

export default router;
