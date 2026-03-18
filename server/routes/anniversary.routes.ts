import { Router } from "express";
import asyncHandler from "express-async-handler";
import * as dayGenresController from "../controllers/anniversary/dayGenres.controller.js";
import * as daysController from "../controllers/anniversary/days.controller.js";
import * as genresController from "../controllers/anniversary/genres.controller.js";

const router: Router = Router();

// Next anniversary（/days より先に登録する必要がある）
router.get("/next", asyncHandler(daysController.getNextAnniversaryDay));

// Days
// monthルートは:idより先に登録する必要がある
router.get(
	"/days/month/:month",
	asyncHandler(daysController.getAnniversaryDaysByMonth),
);
router.get("/days", asyncHandler(daysController.getAllAnniversaryDays));
router.get("/days/:id", asyncHandler(daysController.getAnniversaryDayById));
router.post("/days", asyncHandler(daysController.createAnniversaryDay));
router.put("/days/:id", asyncHandler(daysController.updateAnniversaryDay));
router.delete("/days/:id", asyncHandler(daysController.deleteAnniversaryDay));

// Genres
router.get("/genres", asyncHandler(genresController.getAllAnniversaryGenres));
router.get(
	"/genres/:id",
	asyncHandler(genresController.getAnniversaryGenreById),
);
router.post("/genres", asyncHandler(genresController.createAnniversaryGenre));
router.put(
	"/genres/:id",
	asyncHandler(genresController.updateAnniversaryGenre),
);
router.delete(
	"/genres/:id",
	asyncHandler(genresController.deleteAnniversaryGenre),
);

// DayGenres（記念日とジャンルの紐付け）
router.get(
	"/days/:dayId/genres",
	asyncHandler(dayGenresController.getDayGenresByDayId),
);
router.post("/day-genres", asyncHandler(dayGenresController.createDayGenre));
router.delete(
	"/day-genres/:id",
	asyncHandler(dayGenresController.deleteDayGenre),
);

export default router;
