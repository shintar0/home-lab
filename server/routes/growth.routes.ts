import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as childrenController from "../controllers/growth/children.controller.js";
import * as recordsController from "../controllers/growth/records.controller.js";
import * as standardGrowthDataController from "../controllers/growth/standard-growth-data.controller.js";

const router: Router = Router();

router.get("/children", asyncHandler(childrenController.getChildrenController));
router.get(
	"/children/:id",
	asyncHandler(childrenController.getChildByIdController),
);
router.post(
	"/children",
	asyncHandler(childrenController.createChildController),
);
router.put(
	"/children/:id",
	asyncHandler(childrenController.updateChildController),
);
router.delete(
	"/children/:id",
	asyncHandler(childrenController.deleteChildController),
);

router.get("/records", asyncHandler(recordsController.getRecordsController));
router.get(
	"/records/:id",
	asyncHandler(recordsController.getRecordByIdController),
);
router.post("/records", asyncHandler(recordsController.createRecordController));
router.put(
	"/records/:id",
	asyncHandler(recordsController.updateRecordController),
);
router.delete(
	"/records/:id",
	asyncHandler(recordsController.deleteRecordController),
);

router.get(
	"/standard-growth-data",
	asyncHandler(standardGrowthDataController.getStandardGrowthDataController),
);

export default router;
