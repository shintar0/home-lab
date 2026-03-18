import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as assetsController from "../controllers/money/assets.controller.js";
import * as categoriesController from "../controllers/money/categories.controller.js";
import * as categoryGroupsController from "../controllers/money/category-groups.controller.js";
import * as itemCategoriesController from "../controllers/money/item-categories.controller.js";
import * as monthlyMemosController from "../controllers/money/monthly-memos.controller.js";
import * as recordsController from "../controllers/money/records.controller.js";

const router: Router = Router();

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

// Item Categories
router.get(
	"/item-categories",
	asyncHandler(itemCategoriesController.getItemCategories),
);
router.get(
	"/item-categories/:id",
	asyncHandler(itemCategoriesController.getItemCategoryById),
);
router.put(
	"/item-categories",
	asyncHandler(itemCategoriesController.upsertItemCategory),
);
router.delete(
	"/item-categories/:id",
	asyncHandler(itemCategoriesController.deleteItemCategory),
);

// Records
router.get("/records", asyncHandler(recordsController.getAllRecords));
router.get("/records/:id", asyncHandler(recordsController.getRecordById));
router.put("/records", asyncHandler(recordsController.upsertRecord));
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
router.put(
	"/monthly-memos",
	asyncHandler(monthlyMemosController.upsertMonthlyMemo),
);
router.delete(
	"/monthly-memos/:id",
	asyncHandler(monthlyMemosController.deleteMonthlyMemo),
);

// Assets
router.get("/assets", asyncHandler(assetsController.getAllAssets));
router.get("/assets/:id", asyncHandler(assetsController.getAssetById));
router.put("/assets", asyncHandler(assetsController.upsertAsset));
router.delete("/assets/:id", asyncHandler(assetsController.deleteAsset));

// 月ロック切り替え
router.put("/lock", asyncHandler(assetsController.lockMonth));

export default router;
