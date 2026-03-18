import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as entriesController from "../controllers/password/entries.controller.js";

const router: Router = Router();

router.get("/", asyncHandler(entriesController.getAllPasswordEntries));
router.post("/", asyncHandler(entriesController.createPasswordEntry));
router.put("/:id", asyncHandler(entriesController.updatePasswordEntry));
router.delete("/:id", asyncHandler(entriesController.deletePasswordEntry));

export default router;
