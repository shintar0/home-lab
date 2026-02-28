import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as bookmarksController from "../controllers/bookmark/bookmarks.controller.js";

const router = Router();

// fetch-meta は /:id より先に登録してルートの競合を防ぐ
router.get("/fetch-meta", asyncHandler(bookmarksController.fetchMeta));
router.get("/", asyncHandler(bookmarksController.getAllBookmarks));
router.get("/:id", asyncHandler(bookmarksController.getBookmarkById));
router.post("/", asyncHandler(bookmarksController.createBookmark));
router.put("/:id", asyncHandler(bookmarksController.updateBookmark));
router.delete("/:id", asyncHandler(bookmarksController.deleteBookmark));

export default router;
