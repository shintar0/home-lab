import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as gamesController from "../controllers/mahjong/games.controller.js";
import * as matchesController from "../controllers/mahjong/matches.controller.js";
import * as playersController from "../controllers/mahjong/players.controller.js";

const router: Router = Router();

// Players
router.get("/players", asyncHandler(playersController.getAllPlayers));
router.get("/players/:id", asyncHandler(playersController.getPlayerById));
router.post("/players", asyncHandler(playersController.createPlayer));
router.put("/players/:id", asyncHandler(playersController.updatePlayer));
router.delete("/players/:id", asyncHandler(playersController.deletePlayer));

// Matches
router.get("/matches", asyncHandler(matchesController.getAllMatches));
router.get("/matches/:id", asyncHandler(matchesController.getMatchById));
router.post("/matches", asyncHandler(matchesController.createMatch));
router.put("/matches/:id", asyncHandler(matchesController.updateMatch));
router.delete("/matches/:id", asyncHandler(matchesController.deleteMatch));

// Games
router.post("/games", asyncHandler(gamesController.createGame));
router.put("/games/:id", asyncHandler(gamesController.updateGame));
router.delete("/games/:id", asyncHandler(gamesController.deleteGame));

export default router;
