import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as bookmarksController from "../controllers/bookmark/bookmarks.controller.js";
import * as bookmarkTagController from "../controllers/bookmark/bookmarkTag.controller.js";

const router: Router = Router();

// タグ全体管理（/tags は /:id より前に登録してルートの衝突を防ぐ）
router.get("/tags", asyncHandler(bookmarkTagController.getAllBookmarkTags));
router.post("/tags", asyncHandler(bookmarkTagController.createBookmarkTag));
router.delete(
	"/tags/:tagId",
	asyncHandler(bookmarkTagController.deleteBookmarkTag),
);

// fetch-meta は /:id より先に登録してルートの競合を防ぐ
router.get("/fetch-meta", asyncHandler(bookmarksController.fetchMeta));
router.get("/", asyncHandler(bookmarksController.getAllBookmarks));
router.get("/:id", asyncHandler(bookmarksController.getBookmarkById));
router.post("/", asyncHandler(bookmarksController.createBookmark));
router.put("/:id", asyncHandler(bookmarksController.updateBookmark));
router.delete("/:id", asyncHandler(bookmarksController.deleteBookmark));

// ブックマーク別タグ管理
router.get(
	"/:id/tags",
	asyncHandler(bookmarkTagController.getBookmarkTagsByBookmarkId),
);
router.post(
	"/:id/tags",
	asyncHandler(bookmarkTagController.attachTagToBookmark),
);
router.delete(
	"/:id/tags/:tagId",
	asyncHandler(bookmarkTagController.detachTagFromBookmark),
);

export default router;
