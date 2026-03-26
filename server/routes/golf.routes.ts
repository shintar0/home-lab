import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as achievementsController from "../controllers/golf/achievements.controller.js";
import * as analyticsController from "../controllers/golf/analytics.controller.js";
import * as clubsController from "../controllers/golf/clubs.controller.js";
import * as clubTagController from "../controllers/golf/clubTag.controller.js";
import * as companionController from "../controllers/golf/companion.controller.js";
import * as coursesController from "../controllers/golf/courses.controller.js";
import * as holesController from "../controllers/golf/holes.controller.js";
import * as myClubsController from "../controllers/golf/my-clubs.controller.js";
import * as roundBulkController from "../controllers/golf/round-bulk.controller.js";
import * as roundsController from "../controllers/golf/rounds.controller.js";
import * as scoresController from "../controllers/golf/scores.controller.js";
import * as summaryController from "../controllers/golf/summary.controller.js";

const router: Router = Router();

// Summary
router.get("/summary", asyncHandler(summaryController.getSummary));

// Achievements
router.get(
	"/achievements",
	asyncHandler(achievementsController.getGolfAchievements),
);

// Analytics
router.get("/analytics", asyncHandler(analyticsController.getGolfAnalytics));

// タグ全体管理（/clubs/tags は /clubs/:id より前に登録してルートの衝突を防ぐ）
router.get("/clubs/tags", asyncHandler(clubTagController.getAllClubTags));
router.post("/clubs/tags", asyncHandler(clubTagController.createClubTag));
router.delete(
	"/clubs/tags/:tagId",
	asyncHandler(clubTagController.deleteClubTag),
);

// Clubs
router.get("/clubs", asyncHandler(clubsController.getAllClubs));
router.get("/clubs/:id", asyncHandler(clubsController.getClubById));
router.post("/clubs", asyncHandler(clubsController.createClub));
router.put("/clubs/:id", asyncHandler(clubsController.updateClub));
router.delete("/clubs/:id", asyncHandler(clubsController.deleteClub));

// ゴルフ場別タグ管理
router.get(
	"/clubs/:id/tags",
	asyncHandler(clubTagController.getClubTagsByClubId),
);
router.post("/clubs/:id/tags", asyncHandler(clubTagController.attachTagToClub));
router.delete(
	"/clubs/:id/tags/:tagId",
	asyncHandler(clubTagController.detachTagFromClub),
);

// Courses
router.get("/courses", asyncHandler(coursesController.getAllCourses));
router.get("/courses/:id", asyncHandler(coursesController.getCourseById));
router.post("/courses", asyncHandler(coursesController.createCourse));
router.put("/courses/:id", asyncHandler(coursesController.updateCourse));
router.delete("/courses/:id", asyncHandler(coursesController.deleteCourse));

// Holes
router.get("/holes", asyncHandler(holesController.getAllHoles));
router.get("/holes/:id", asyncHandler(holesController.getHoleById));
router.post("/holes", asyncHandler(holesController.createHole));
router.put("/holes/:id", asyncHandler(holesController.updateHole));
router.delete("/holes/:id", asyncHandler(holesController.deleteHole));

// Rounds
router.get("/rounds", asyncHandler(roundsController.getAllRounds));
router.get("/rounds/:id", asyncHandler(roundsController.getRoundById));
router.post("/rounds", asyncHandler(roundsController.createRound));
router.post("/rounds/bulk", asyncHandler(roundBulkController.createRound));
router.put("/rounds/bulk/:id", asyncHandler(roundBulkController.updateRound));
router.delete(
	"/rounds/bulk/:id",
	asyncHandler(roundBulkController.deleteRound),
);
router.put("/rounds/:id", asyncHandler(roundsController.updateRound));
router.delete("/rounds/:id", asyncHandler(roundsController.deleteRound));

// ラウンド別同伴者管理（/rounds/:id/companions）
router.get(
	"/rounds/:id/companions",
	asyncHandler(companionController.getCompanionsByRoundId),
);
router.post(
	"/rounds/:id/companions",
	asyncHandler(companionController.attachCompanionToRound),
);
router.delete(
	"/rounds/:id/companions/:companionId",
	asyncHandler(companionController.detachCompanionFromRound),
);

// 同伴者マスタ管理（/companions）
router.get("/companions", asyncHandler(companionController.getAllCompanions));
router.post("/companions", asyncHandler(companionController.createCompanion));
router.put(
	"/companions/:companionId",
	asyncHandler(companionController.updateCompanion),
);
router.delete(
	"/companions/:companionId",
	asyncHandler(companionController.deleteCompanion),
);

// Scores
router.get("/scores", asyncHandler(scoresController.getAllScores));
router.get("/scores/:id", asyncHandler(scoresController.getScoreById));
router.post("/scores", asyncHandler(scoresController.createScore));
router.put("/scores/:id", asyncHandler(scoresController.updateScore));
router.delete("/scores/:id", asyncHandler(scoresController.deleteScore));

// My Clubs（マイクラブセット）
router.get("/my-clubs", asyncHandler(myClubsController.getAllMyClubs));
router.get("/my-clubs/:id", asyncHandler(myClubsController.getMyClubById));
router.post("/my-clubs", asyncHandler(myClubsController.createMyClub));
router.put("/my-clubs/:id", asyncHandler(myClubsController.updateMyClub));
router.delete("/my-clubs/:id", asyncHandler(myClubsController.deleteMyClub));

export default router;
