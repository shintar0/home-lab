import { Router } from "express";
import * as settingsController from "../controllers/settings.controller.js";
import asyncHandler from "express-async-handler";

const router = Router();

router.get("/", asyncHandler(settingsController.get));
router.put("/", asyncHandler(settingsController.update));

export default router;
