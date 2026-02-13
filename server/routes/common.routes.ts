import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as settingsController from "../controllers/common/settings.controller.js";

const router = Router();

router.get("/settings", asyncHandler(settingsController.getCommonSettings));
router.put("/settings", asyncHandler(settingsController.upsertCommonSetting));

export default router;
