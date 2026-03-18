import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as spotsController from "../controllers/spot/spots.controller.js";

const router: Router = Router();

router.get("/", asyncHandler(spotsController.getAllSpots));
router.get("/:id", asyncHandler(spotsController.getSpotById));
router.post("/", asyncHandler(spotsController.createSpot));
router.put("/:id", asyncHandler(spotsController.updateSpot));
router.delete("/:id", asyncHandler(spotsController.deleteSpot));

export default router;
