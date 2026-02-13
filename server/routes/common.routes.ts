import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as commonSettingsController from "../controllers/common.settings.controller.js";

const router = Router();

router.get(
	"/settings",
	asyncHandler(commonSettingsController.getCommonSettings),
);
router.put(
	"/settings",
	asyncHandler(commonSettingsController.upsertCommonSetting),
);

export default router;
