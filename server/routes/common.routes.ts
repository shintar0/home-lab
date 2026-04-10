import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as announcementsController from "../controllers/common/announcements.controller.js";
import * as settingsController from "../controllers/common/settings.controller.js";
import * as settingsPasswordController from "../controllers/common/settings-password.controller.js";
import * as superSecretPasswordController from "../controllers/common/super-secret-password.controller.js";

const router: Router = Router();

router.get(
	"/announcements",
	asyncHandler(announcementsController.getAnnouncements),
);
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

// スーパーシークレットパスワード
router.get(
	"/super-secret-password/status",
	asyncHandler(superSecretPasswordController.getSuperSecretPasswordStatus),
);
router.post(
	"/super-secret-password/setup",
	asyncHandler(superSecretPasswordController.setupSuperSecretPassword),
);
router.post(
	"/super-secret-password/verify",
	asyncHandler(superSecretPasswordController.verifySuperSecretPassword),
);

export default router;
