import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as movieController from "../controllers/movie/movie.controller.js";

const router = Router();

router.get("/", asyncHandler(movieController.getAllMovies));
router.get("/:id", asyncHandler(movieController.getMovieById));
router.post("/", asyncHandler(movieController.createMovie));
router.put("/:id", asyncHandler(movieController.updateMovie));
router.delete("/:id", asyncHandler(movieController.deleteMovie));

export default router;
