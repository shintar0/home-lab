import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as menusController from "../controllers/recipe/menus.controller.js";
import * as storesController from "../controllers/recipe/stores.controller.js";

const router = Router();

router.get("/menus", asyncHandler(menusController.getAllRecipeMenus));
router.get("/menus/:id", asyncHandler(menusController.getRecipeMenuById));
router.post("/menus", asyncHandler(menusController.createRecipeMenu));
router.put("/menus/:id", asyncHandler(menusController.updateRecipeMenu));
router.delete("/menus/:id", asyncHandler(menusController.deleteRecipeMenu));

router.get("/stores", asyncHandler(storesController.getAllRecipeStores));
router.get("/stores/:id", asyncHandler(storesController.getRecipeStoreById));
router.post("/stores", asyncHandler(storesController.createRecipeStore));
router.put("/stores/:id", asyncHandler(storesController.updateRecipeStore));
router.delete("/stores/:id", asyncHandler(storesController.deleteRecipeStore));

export default router;
