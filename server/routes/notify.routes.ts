import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as notifyController from "../controllers/notify/notify.controller.js";
import { bearerAuth } from "../middlewares/bearerAuth.js";

const router = Router();

// すべての /notify エンドポイントに Bearer 認証を適用
router.use(bearerAuth);

router.post("/monthly", asyncHandler(notifyController.sendMonthlyNotification));
router.post("/daily", asyncHandler(notifyController.sendDailyNotification));

export default router;
