import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as mangaController from "../controllers/manga/manga.controller.js";
import * as mangaTagController from "../controllers/manga/mangaTag.controller.js";
import * as mangaThumbnailController from "../controllers/manga/mangaThumbnail.controller.js";

const router: Router = Router();

// タグ全体管理（/tags は /:id より前に登録してルートの衝突を防ぐ）
router.get("/tags", asyncHandler(mangaTagController.getAllMangaTags));
router.post("/tags", asyncHandler(mangaTagController.createMangaTag));
router.delete("/tags/:tagId", asyncHandler(mangaTagController.deleteMangaTag));

router.get("/", asyncHandler(mangaController.getAllMangas));
router.get("/:id", asyncHandler(mangaController.getMangaById));
router.post("/", asyncHandler(mangaController.createManga));
// presign は /:id より前に定義してルートの衝突を防ぐ
router.post("/presign", asyncHandler(mangaController.presignMangaUpload));
router.put("/:id", asyncHandler(mangaController.updateManga));
router.delete("/:id", asyncHandler(mangaController.deleteManga));

// 漫画別タグ管理
router.get("/:id/tags", asyncHandler(mangaTagController.getMangaTagsByMangaId));
router.post("/:id/tags", asyncHandler(mangaTagController.attachTagToManga));
router.delete(
	"/:id/tags/:tagId",
	asyncHandler(mangaTagController.detachTagFromManga),
);

// 漫画別サムネイル管理
router.get(
	"/:id/thumbnail",
	asyncHandler(mangaThumbnailController.getMangaThumbnail),
);
router.post(
	"/:id/thumbnail",
	asyncHandler(mangaThumbnailController.upsertMangaThumbnail),
);
router.delete(
	"/:id/thumbnail",
	asyncHandler(mangaThumbnailController.deleteMangaThumbnail),
);

export default router;
