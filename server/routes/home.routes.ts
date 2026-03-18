import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as homeCountsController from "../controllers/home/home-counts.controller.js";

const router: Router = Router();

router.get("/counts", asyncHandler(homeCountsController.getHomeCounts));

export default router;
