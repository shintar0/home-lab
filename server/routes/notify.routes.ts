import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as notifyController from "../controllers/notify/notify.controller.js";
import { bearerAuth } from "../middlewares/bearerAuth.js";

const router = Router();

// すべての /notify エンドポイントに Bearer 認証を適用
router.use(bearerAuth);

router.post(
	"/daily/0900",
	asyncHandler(notifyController.sendDaily0900Notification),
);

router.post(
	"/daily/1200",
	asyncHandler(notifyController.sendDaily1200Notification),
);

export default router;
