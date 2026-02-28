import { Router } from "express";
import anniversaryRoutes from "./anniversary.routes.js";
import authenticationRoutes from "./authentication.routes.js";
import bookmarkRoutes from "./bookmark.routes.js";
import commonRoutes from "./common.routes.js";
import golfRoutes from "./golf.routes.js";
import growthRoutes from "./growth.routes.js";
import healthRoutes from "./health.routes.js";
import mangaRoutes from "./manga.routes.js";
import moneyRoutes from "./money.routes.js";
import movieRoutes from "./movie.routes.js";
import noteRoutes from "./note.routes.js";
import notifyRoutes from "./notify.routes.js";
import passwordRoutes from "./password.routes.js";
import recipeRoutes from "./recipe.routes.js";
import spotRoutes from "./spot.routes.js";

const router = Router();

router.use("/common", commonRoutes);
router.use("/golf", golfRoutes);
router.use("/growth", growthRoutes);
router.use("/health", healthRoutes);
router.use("/money", moneyRoutes);
router.use("/notify", notifyRoutes);
router.use("/passwords", passwordRoutes);
router.use("/recipe", recipeRoutes);
router.use("/notes", noteRoutes);
router.use("/authentication", authenticationRoutes);
router.use("/anniversary", anniversaryRoutes);
router.use("/spots", spotRoutes);
router.use("/bookmarks", bookmarkRoutes);
router.use("/manga", mangaRoutes);
router.use("/movie", movieRoutes);

export default router;
