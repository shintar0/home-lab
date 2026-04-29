import type { Days, DayWithGenres } from "../../../types/anniversary.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { DaysRepository } from "../../repositories/anniversary/days.repository.js";

/** JST（UTC+9）基準で今日の日付を YYYY-MM-DD 形式で返す */
const getTodayJST = (): string =>
	new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });

/** 記念日リストにジャンル情報を付与する内部ヘルパー */
const attachGenresToDays = async (
	dayList: Days[],
	repo: DaysRepository,
): Promise<DayWithGenres[]> => {
	if (dayList.length === 0) return [];

	const allDayGenres = await repo.findAllDayGenresWithGenre();

	return dayList.map((day) => {
		const relatedGenres = allDayGenres
			.filter((dg) => dg.day_id === day.id)
			.map((dg) => ({
				id: dg.genre_id,
				name: dg.genre_name,
				created_at: dg.genre_created_at,
				updated_at: dg.genre_updated_at,
			}));
		return { day, genres: relatedGenres };
	});
};

/** [一覧取得] 全記念日をジャンル付きで取得 */
export const getAnniversaryDays = async (
	repo: DaysRepository,
): Promise<DayWithGenres[]> => {
	const allDays = await repo.findAll();
	return await attachGenresToDays(allDays, repo);
};

/**
 * [月別取得] 指定月・年の記念日をジャンル付きで取得
 * repeat_type に応じてフィルタリング:
 *   - null / 'yearly': 月が一致すれば毎年表示（後方互換でnullはyearly扱い）
 *   - 'monthly': 毎月表示
 *   - 'none': 月と年が完全一致する場合のみ表示
 */
export const getAnniversaryDaysByMonth = async (
	month: number,
	year: number,
	repo: DaysRepository,
): Promise<DayWithGenres[]> => {
	const allDays = await repo.findAll();
	const filteredDays = allDays
		.filter((day) => {
			const [yyyy, mm] = day.date.split("-");
			const dayMonth = Number.parseInt(mm, 10);
			const dayYear = Number.parseInt(yyyy, 10);
			const repeatType = day.repeat_type ?? "yearly";

			if (repeatType === "monthly") return true;
			if (repeatType === "yearly") return dayMonth === month;
			return dayMonth === month && dayYear === year;
		})
		.sort((a, b) => a.date.split("-")[2].localeCompare(b.date.split("-")[2]));
	return await attachGenresToDays(filteredDays, repo);
};

/** [個別取得] IDで記念日をジャンル付きで取得 */
export const getAnniversaryDayById = async (
	id: number,
	repo: DaysRepository,
): Promise<DayWithGenres> => {
	const day = await repo.findById(id);
	if (!day) {
		throw new NotFoundError(`Anniversary day with ID ${id} not found.`);
	}
	const withGenres = await attachGenresToDays([day], repo);
	return withGenres[0];
};

/** [新規作成] 記念日を新規作成 */
export const createAnniversaryDay = async (
	newDay: Omit<Days, "id" | "created_at" | "updated_at">,
	repo: DaysRepository,
): Promise<Days> => {
	return await repo.create(newDay);
};

/** [更新] 記念日を更新 */
export const updateAnniversaryDay = async (
	id: number,
	newDay: Omit<Days, "id" | "created_at" | "updated_at">,
	repo: DaysRepository,
): Promise<Days> => {
	const result = await repo.update(id, newDay);
	if (!result) {
		throw new NotFoundError(`Anniversary day with ID ${id} not found.`);
	}
	return result;
};

/** [削除] 記念日を削除（関連するジャンル紐付けも削除） */
export const deleteAnniversaryDay = async (
	id: number,
	repo: DaysRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Anniversary day with ID ${id} not found.`);
	}
};

/** [本日分取得] 今日の月日に一致する記念日をジャンル付きで全件取得 */
export const getTodayAnniversaryDays = async (
	repo: DaysRepository,
): Promise<DayWithGenres[]> => {
	const todayStr = getTodayJST();
	const [todayYyyy, todayMm, todayDd] = todayStr.split("-");

	const allDays = await repo.findAll();
	const todayDays = allDays.filter((day) => {
		const [yyyy, mm, dd] = day.date.split("-");
		const repeatType = day.repeat_type ?? "yearly";

		if (repeatType === "monthly") return dd === todayDd;
		if (repeatType === "yearly") return mm === todayMm && dd === todayDd;
		return yyyy === todayYyyy && mm === todayMm && dd === todayDd;
	});

	return await attachGenresToDays(todayDays, repo);
};

/** [直近3件取得] 今日以降の記念日を近い順に最大3件取得（ジャンル付き） */
export const getNextAnniversaryDay = async (
	repo: DaysRepository,
): Promise<import("../../../types/anniversary.js").NextAnniversary> => {
	const allDays = await repo.findAll();
	if (allDays.length === 0) return [];

	const todayStr = getTodayJST();
	const today = new Date(`${todayStr}T00:00:00`);

	type Candidate = {
		day: (typeof allDays)[number];
		upcoming_date: string;
		days_until: number;
	};

	const candidates: Candidate[] = [];

	const calcDaysUntil = (target: Date): number =>
		Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

	const pad = (n: number): string => String(n).padStart(2, "0");

	for (const day of allDays) {
		const [_yyyy, mm, dd] = day.date.split("-");
		const repeatType = day.repeat_type ?? "yearly";

		if (repeatType === "none") {
			const eventDate = new Date(`${day.date}T00:00:00`);
			if (Number.isNaN(eventDate.getTime())) continue;
			const daysUntil = calcDaysUntil(eventDate);
			if (daysUntil >= 0) {
				candidates.push({
					day,
					upcoming_date: day.date,
					days_until: daysUntil,
				});
			}
		} else if (repeatType === "monthly") {
			const thisYear = today.getFullYear();
			const thisMonth = today.getMonth() + 1;
			const thisMonthDate = new Date(
				`${thisYear}-${pad(thisMonth)}-${dd}T00:00:00`,
			);
			if (Number.isNaN(thisMonthDate.getTime())) continue;

			const daysUntilThisMonth = calcDaysUntil(thisMonthDate);
			if (daysUntilThisMonth >= 0) {
				candidates.push({
					day,
					upcoming_date: `${thisYear}-${pad(thisMonth)}-${dd}`,
					days_until: daysUntilThisMonth,
				});
			} else {
				const nextMonthDate = new Date(thisYear, thisMonth, Number(dd));
				if (Number.isNaN(nextMonthDate.getTime())) continue;
				const nextYyyy = nextMonthDate.getFullYear();
				const nextMm = nextMonthDate.getMonth() + 1;
				candidates.push({
					day,
					upcoming_date: `${nextYyyy}-${pad(nextMm)}-${dd}`,
					days_until: calcDaysUntil(nextMonthDate),
				});
			}
		} else {
			const thisYear = today.getFullYear();
			const thisYearDate = new Date(`${thisYear}-${mm}-${dd}T00:00:00`);
			if (Number.isNaN(thisYearDate.getTime())) continue;

			const daysUntilThisYear = calcDaysUntil(thisYearDate);
			if (daysUntilThisYear >= 0) {
				candidates.push({
					day,
					upcoming_date: `${thisYear}-${mm}-${dd}`,
					days_until: daysUntilThisYear,
				});
			} else {
				const nextYearDate = new Date(`${thisYear + 1}-${mm}-${dd}T00:00:00`);
				if (Number.isNaN(nextYearDate.getTime())) continue;
				candidates.push({
					day,
					upcoming_date: `${thisYear + 1}-${mm}-${dd}`,
					days_until: calcDaysUntil(nextYearDate),
				});
			}
		}
	}

	if (candidates.length === 0) return [];

	candidates.sort((a, b) => a.days_until - b.days_until);
	const top3 = candidates.slice(0, 3);

	const withGenres = await attachGenresToDays(
		top3.map((c) => c.day),
		repo,
	);

	return top3.map((c, i) => ({
		...withGenres[i],
		upcoming_date: c.upcoming_date,
		days_until: c.days_until,
	}));
};
