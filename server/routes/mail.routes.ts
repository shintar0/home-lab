import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as mailBlacklistController from "../controllers/mail/mailBlacklist.controller.js";
import * as subjectFilterController from "../controllers/mail/subjectFilter.controller.js";

const router: Router = Router();

router.get(
	"/blacklist",
	asyncHandler(mailBlacklistController.getAllMailBlacklist),
);
router.post(
	"/blacklist",
	asyncHandler(mailBlacklistController.createMailBlacklist),
);
router.put(
	"/blacklist/:id",
	asyncHandler(mailBlacklistController.updateMailBlacklist),
);
router.delete(
	"/blacklist/:id",
	asyncHandler(mailBlacklistController.deleteMailBlacklist),
);

router.get(
	"/subject-filter",
	asyncHandler(subjectFilterController.getAllSubjectFilters),
);
router.post(
	"/subject-filter",
	asyncHandler(subjectFilterController.createSubjectFilter),
);
router.put(
	"/subject-filter/:id",
	asyncHandler(subjectFilterController.updateSubjectFilter),
);
router.delete(
	"/subject-filter/:id",
	asyncHandler(subjectFilterController.deleteSubjectFilter),
);

export default router;
