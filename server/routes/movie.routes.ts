import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as movieController from "../controllers/movie/movie.controller.js";
import * as movieTagController from "../controllers/movie/movieTag.controller.js";
import * as movieThumbnailController from "../controllers/movie/movieThumbnail.controller.js";

const router: Router = Router();

// タグ全体管理（/tags は /:id より前に登録してルートの衝突を防ぐ）
router.get("/tags", asyncHandler(movieTagController.getAllMovieTags));
router.post("/tags", asyncHandler(movieTagController.createMovieTag));
router.delete("/tags/:tagId", asyncHandler(movieTagController.deleteMovieTag));

router.get("/", asyncHandler(movieController.getAllMovies));
router.get("/:id", asyncHandler(movieController.getMovieById));
router.post("/", asyncHandler(movieController.createMovie));
// presign は /:id より前に定義してルートの衝突を防ぐ
router.post("/presign", asyncHandler(movieController.presignMovieUpload));
router.put("/:id", asyncHandler(movieController.updateMovie));
router.delete("/:id", asyncHandler(movieController.deleteMovie));

// 動画別タグ管理
router.get("/:id/tags", asyncHandler(movieTagController.getMovieTagsByMovieId));
router.post("/:id/tags", asyncHandler(movieTagController.attachTagToMovie));
router.delete(
	"/:id/tags/:tagId",
	asyncHandler(movieTagController.detachTagFromMovie),
);

// 動画別サムネイル管理
router.get(
	"/:id/thumbnail",
	asyncHandler(movieThumbnailController.getMovieThumbnail),
);
router.post(
	"/:id/thumbnail",
	asyncHandler(movieThumbnailController.upsertMovieThumbnail),
);
router.delete(
	"/:id/thumbnail",
	asyncHandler(movieThumbnailController.deleteMovieThumbnail),
);

export default router;
