import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as filesController from "../controllers/note/files.controller.js";

const router: Router = Router();

router.get("/", asyncHandler(filesController.getAllNoteFiles));
router.get("/:id", asyncHandler(filesController.getNoteFile));
router.post("/", asyncHandler(filesController.createNoteFile));
router.put("/:id", asyncHandler(filesController.updateNoteFile));
router.delete("/:id", asyncHandler(filesController.deleteNoteFile));

export default router;
