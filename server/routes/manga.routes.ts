import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as mangaController from "../controllers/manga/manga.controller.js";

const router = Router();

router.get("/", asyncHandler(mangaController.getAllMangas));
router.get("/:id", asyncHandler(mangaController.getMangaById));
router.post("/", asyncHandler(mangaController.createManga));
// presign は /:id より前に定義してルートの衝突を防ぐ
router.post("/presign", asyncHandler(mangaController.presignMangaUpload));
router.put("/:id", asyncHandler(mangaController.updateManga));
router.delete("/:id", asyncHandler(mangaController.deleteManga));

export default router;
