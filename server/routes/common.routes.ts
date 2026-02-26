import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as settingsController from "../controllers/common/settings.controller.js";
import * as settingsPasswordController from "../controllers/common/settings-password.controller.js";

const router = Router();

router.get("/settings", asyncHandler(settingsController.getCommonSettings));
router.put("/settings", asyncHandler(settingsController.upsertCommonSetting));

// 設定パスワード
router.get(
	"/settings-password/status",
	asyncHandler(settingsPasswordController.getSettingsPasswordStatus),
);
router.post(
	"/settings-password/setup",
	asyncHandler(settingsPasswordController.setupSettingsPassword),
);
router.post(
	"/settings-password/verify",
	asyncHandler(settingsPasswordController.verifySettingsPassword),
);

export default router;
