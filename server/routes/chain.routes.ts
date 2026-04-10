import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as chainStoresController from "../controllers/chain/chainStores.controller.js";
import * as chainTagsController from "../controllers/chain/chainTags.controller.js";

const router: Router = Router();

// チェーン店タグ
router.get("/tags", asyncHandler(chainTagsController.getAllChainTags));
router.post("/tags", asyncHandler(chainTagsController.createChainTag));
router.delete("/tags/:id", asyncHandler(chainTagsController.deleteChainTag));

// チェーン店
router.get("/stores", asyncHandler(chainStoresController.getAllChainStores));
router.get(
	"/stores/:id",
	asyncHandler(chainStoresController.getChainStoreById),
);
router.post("/stores", asyncHandler(chainStoresController.createChainStore));
router.put("/stores/:id", asyncHandler(chainStoresController.updateChainStore));
router.delete(
	"/stores/:id",
	asyncHandler(chainStoresController.deleteChainStore),
);

export default router;
