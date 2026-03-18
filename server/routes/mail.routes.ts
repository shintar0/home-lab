import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as mailBlacklistController from "../controllers/mail/mailBlacklist.controller.js";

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

export default router;
