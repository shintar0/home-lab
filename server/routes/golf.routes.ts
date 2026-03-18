import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as clubsController from "../controllers/golf/clubs.controller.js";
import * as coursesController from "../controllers/golf/courses.controller.js";
import * as distanceNotesController from "../controllers/golf/distance-notes.controller.js";
import * as holesController from "../controllers/golf/holes.controller.js";
import * as myClubsController from "../controllers/golf/my-clubs.controller.js";
import * as practiceNotesController from "../controllers/golf/practice-notes.controller.js";
import * as roundBulkController from "../controllers/golf/round-bulk.controller.js";
import * as roundsController from "../controllers/golf/rounds.controller.js";
import * as scoresController from "../controllers/golf/scores.controller.js";
import * as summaryController from "../controllers/golf/summary.controller.js";

const router: Router = Router();

// Summary
router.get("/summary", asyncHandler(summaryController.getSummary));

// Clubs
router.get("/clubs", asyncHandler(clubsController.getAllClubs));
router.get("/clubs/:id", asyncHandler(clubsController.getClubById));
router.post("/clubs", asyncHandler(clubsController.createClub));
router.put("/clubs/:id", asyncHandler(clubsController.updateClub));
router.delete("/clubs/:id", asyncHandler(clubsController.deleteClub));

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

// Practice Notes（練習日記）
router.get(
	"/practice-notes",
	asyncHandler(practiceNotesController.getAllPracticeNotes),
);
router.get(
	"/practice-notes/:id",
	asyncHandler(practiceNotesController.getPracticeNoteById),
);
router.post(
	"/practice-notes",
	asyncHandler(practiceNotesController.createPracticeNote),
);
router.put(
	"/practice-notes/:id",
	asyncHandler(practiceNotesController.updatePracticeNote),
);
router.delete(
	"/practice-notes/:id",
	asyncHandler(practiceNotesController.deletePracticeNote),
);

// Distance Notes（距離メモ）
router.get(
	"/distance-notes",
	asyncHandler(distanceNotesController.getAllDistanceNotes),
);
router.get(
	"/distance-notes/:id",
	asyncHandler(distanceNotesController.getDistanceNoteById),
);
router.post(
	"/distance-notes",
	asyncHandler(distanceNotesController.createDistanceNote),
);
router.put(
	"/distance-notes/:id",
	asyncHandler(distanceNotesController.updateDistanceNote),
);
router.delete(
	"/distance-notes/:id",
	asyncHandler(distanceNotesController.deleteDistanceNote),
);

export default router;
