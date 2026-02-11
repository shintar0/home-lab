import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as settingsController from "../controllers/settings.controller.js";

const router = Router();

router.get("/", asyncHandler(settingsController.get));
router.put("/", asyncHandler(settingsController.update));

export default router;
