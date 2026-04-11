import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as karaokeController from "../controllers/karaoke/karaoke.controller.js";
import * as karaokeArtistController from "../controllers/karaoke/karaokeArtist.controller.js";
import * as karaokeSituationController from "../controllers/karaoke/karaokeSituation.controller.js";

const router: Router = Router();

// アーティスト全体管理（/artists は /:id より前に登録してルートの衝突を防ぐ）
router.get(
	"/artists",
	asyncHandler(karaokeArtistController.getAllKaraokeArtists),
);
router.post(
	"/artists",
	asyncHandler(karaokeArtistController.createKaraokeArtist),
);
router.delete(
	"/artists/:artistId",
	asyncHandler(karaokeArtistController.deleteKaraokeArtist),
);

// シチュエーション全体管理（/situations は /:id より前に登録してルートの衝突を防ぐ）
router.get(
	"/situations",
	asyncHandler(karaokeSituationController.getAllKaraokeSituations),
);
router.post(
	"/situations",
	asyncHandler(karaokeSituationController.createKaraokeSituation),
);
router.delete(
	"/situations/:situationId",
	asyncHandler(karaokeSituationController.deleteKaraokeSituation),
);

// 曲管理
router.get("/", asyncHandler(karaokeController.getAllKaraokeSongs));
router.post("/", asyncHandler(karaokeController.createKaraokeSong));
router.get("/:id", asyncHandler(karaokeController.getKaraokeSongById));
router.put("/:id", asyncHandler(karaokeController.updateKaraokeSong));
router.delete("/:id", asyncHandler(karaokeController.deleteKaraokeSong));

// 曲別シチュエーション管理
router.get(
	"/:id/situations",
	asyncHandler(karaokeSituationController.getSituationsByKaraokeSongId),
);
router.post(
	"/:id/situations",
	asyncHandler(karaokeSituationController.attachSituationToKaraokeSong),
);
router.delete(
	"/:id/situations/:situationId",
	asyncHandler(karaokeSituationController.detachSituationFromKaraokeSong),
);

export default router;
