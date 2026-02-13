import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as assetsController from "../controllers/money.assets.controller.js";
import * as categoriesController from "../controllers/money.categories.controller.js";
import * as categoryGroupsController from "../controllers/money.category-groups.controller.js";
import * as monthlyMemosController from "../controllers/money.monthly-memos.controller.js";
import * as recordsController from "../controllers/money.records.controller.js";

const router = Router();

// Category Groups
router.get(
	"/category-groups",
	asyncHandler(categoryGroupsController.getAllCategoryGroups),
);
router.get(
	"/category-groups/:id",
	asyncHandler(categoryGroupsController.getCategoryGroupById),
);
router.post(
	"/category-groups",
	asyncHandler(categoryGroupsController.createCategoryGroup),
);
router.put(
	"/category-groups/:id",
	asyncHandler(categoryGroupsController.updateCategoryGroup),
);
router.delete(
	"/category-groups/:id",
	asyncHandler(categoryGroupsController.deleteCategoryGroup),
);

// Categories
router.get("/categories", asyncHandler(categoriesController.getAllCategories));
router.get(
	"/categories/:id",
	asyncHandler(categoriesController.getCategoryById),
);
router.post("/categories", asyncHandler(categoriesController.createCategory));
router.put(
	"/categories/:id",
	asyncHandler(categoriesController.updateCategory),
);
router.delete(
	"/categories/:id",
	asyncHandler(categoriesController.deleteCategory),
);

// Records
router.get("/records", asyncHandler(recordsController.getAllRecords));
router.get("/records/:id", asyncHandler(recordsController.getRecordById));
router.post("/records", asyncHandler(recordsController.createRecord));
router.put("/records/:id", asyncHandler(recordsController.updateRecord));
router.delete("/records/:id", asyncHandler(recordsController.deleteRecord));

// Monthly Memos
router.get(
	"/monthly-memos",
	asyncHandler(monthlyMemosController.getAllMonthlyMemos),
);
router.get(
	"/monthly-memos/:id",
	asyncHandler(monthlyMemosController.getMonthlyMemoById),
);
router.post(
	"/monthly-memos",
	asyncHandler(monthlyMemosController.createMonthlyMemo),
);
router.put(
	"/monthly-memos/:id",
	asyncHandler(monthlyMemosController.updateMonthlyMemo),
);
router.delete(
	"/monthly-memos/:id",
	asyncHandler(monthlyMemosController.deleteMonthlyMemo),
);

// Assets
router.get("/assets", asyncHandler(assetsController.getAllAssets));
router.get("/assets/:id", asyncHandler(assetsController.getAssetById));
router.post("/assets", asyncHandler(assetsController.createAsset));
router.put("/assets/:id", asyncHandler(assetsController.updateAsset));
router.delete("/assets/:id", asyncHandler(assetsController.deleteAsset));

export default router;
