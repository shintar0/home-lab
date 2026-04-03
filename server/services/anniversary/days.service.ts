import { eq } from "drizzle-orm";
import { dayGenres, days, genres } from "../../../db/schema/anniversary.js";
import type { Days, DayWithGenres } from "../../../types/anniversary.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/** JST（UTC+9）基準で今日の日付を YYYY-MM-DD 形式で返す */
const getTodayJST = (): string =>
	new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });

/**
 * [一覧取得] 全記念日をジャンル付きで取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全記念日の配列（ジャンル付き）
 */
export const getAnniversaryDays = async (
	db: typeof import("../../db.js").db,
): Promise<DayWithGenres[]> => {
	const allDays = await db.select().from(days).orderBy(days.date);
	return await attachGenresToDays(allDays, db);
};

/**
 * [月別取得] 指定月・年の記念日をジャンル付きで取得
 * repeat_type に応じてフィルタリング:
 *   - null / 'yearly': 月が一致すれば毎年表示（後方互換でnullはyearly扱い）
 *   - 'monthly': 毎月表示
 *   - 'none': 月と年が完全一致する場合のみ表示
 * @param month 月（1-12）
 * @param year 年
 * @param db Drizzle ORMのDBインスタンス
 * @return 指定月の記念日の配列（ジャンル付き）
 */
export const getAnniversaryDaysByMonth = async (
	month: number,
	year: number,
	db: typeof import("../../db.js").db,
): Promise<DayWithGenres[]> => {
	const allDays = await db.select().from(days);
	const filteredDays = allDays
		.filter((day) => {
			const [yyyy, mm] = day.date.split("-");
			const dayMonth = Number.parseInt(mm, 10);
			const dayYear = Number.parseInt(yyyy, 10);
			// nullはyearlyとして後方互換で扱う
			const repeatType = day.repeat_type ?? "yearly";

			if (repeatType === "monthly") return true;
			if (repeatType === "yearly") return dayMonth === month;
			// 'none': 月と年が完全一致する場合のみ
			return dayMonth === month && dayYear === year;
		})
		// 年に関わらず月内の「日」順に並べる
		.sort((a, b) => a.date.split("-")[2].localeCompare(b.date.split("-")[2]));
	return await attachGenresToDays(filteredDays, db);
};

/**
 * [個別取得] IDで記念日をジャンル付きで取得
 * @param id 記念日ID
 * @param db Drizzle ORMのDBインスタンス
 * @return 記念日（ジャンル付き）
 * @throws {NotFoundError} 記念日が見つからない場合
 */
export const getAnniversaryDayById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<DayWithGenres> => {
	const result = await db.select().from(days).where(eq(days.id, id)).limit(1);
	const day = result[0];
	if (!day) {
		throw new NotFoundError(`Anniversary day with ID ${id} not found.`);
	}
	const withGenres = await attachGenresToDays([day], db);
	return withGenres[0];
};

/**
 * [新規作成] 記念日を新規作成
 * @param newDay 新規作成する記念日データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された記念日
 */
export const createAnniversaryDay = async (
	newDay: Omit<Days, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Days> => {
	const result = await db.insert(days).values(newDay).returning();
	return result[0];
};

/**
 * [更新] 記念日を更新
 * @param id 記念日ID
 * @param newDay 更新する記念日データ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された記念日
 * @throws {NotFoundError} 記念日が見つからない場合
 */
export const updateAnniversaryDay = async (
	id: number,
	newDay: Omit<Days, "id" | "created_at" | "updated_at">,
	db: typeof import("../../db.js").db,
): Promise<Days> => {
	const result = await db
		.update(days)
		.set({
			date: newDay.date,
			name: newDay.name,
			end_date: newDay.end_date,
			repeat_type: newDay.repeat_type,
			event_type: newDay.event_type,
			memo: newDay.memo,
			updated_at: new Date(),
		})
		.where(eq(days.id, id))
		.returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Anniversary day with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 記念日を削除（関連するジャンル紐付けも削除）
 * @param id 記念日ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 記念日が見つからない場合
 */
export const deleteAnniversaryDay = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	// 関連するジャンル紐付けを先に削除
	await db.delete(dayGenres).where(eq(dayGenres.day_id, id));

	const result = await db.delete(days).where(eq(days.id, id)).returning();
	if (!result || result.length === 0) {
		throw new NotFoundError(`Anniversary day with ID ${id} not found.`);
	}
};

/**
 * [本日分取得] 今日の月日に一致する記念日をジャンル付きで全件取得
 * repeat_type に応じてフィルタリング:
 *   - null / 'yearly': 月・日が一致するものを毎年表示
 *   - 'monthly': 日が一致するものを毎月表示
 *   - 'none': 今日の日付と完全一致するもののみ表示
 * @param db Drizzle ORMのDBインスタンス
 * @return 今日の記念日配列（ジャンル付き）。該当なしの場合は空配列
 */
export const getTodayAnniversaryDays = async (
	db: typeof import("../../db.js").db,
): Promise<DayWithGenres[]> => {
	const todayStr = getTodayJST();
	const [todayYyyy, todayMm, todayDd] = todayStr.split("-");

	const allDays = await db.select().from(days);
	const todayDays = allDays.filter((day) => {
		const [yyyy, mm, dd] = day.date.split("-");
		const repeatType = day.repeat_type ?? "yearly";

		if (repeatType === "monthly") return dd === todayDd;
		if (repeatType === "yearly") return mm === todayMm && dd === todayDd;
		// 'none': 完全一致
		return yyyy === todayYyyy && mm === todayMm && dd === todayDd;
	});

	return await attachGenresToDays(todayDays, db);
};

/**
 * [直近3件取得] 今日以降の記念日を近い順に最大3件取得（ジャンル付き）
 * repeat_type に応じて次回開催日を算出し、近い順に並べて返す
 *   - null / 'yearly': 今年・来年の直近開催日を算出
 *   - 'monthly': 今月・来月の直近開催日を算出
 *   - 'none': 登録日が今日以降の場合のみ対象
 * @param db Drizzle ORMのDBインスタンス
 * @return 近い順に最大3件の記念日配列（登録なしの場合は空配列）
 */
export const getNextAnniversaryDay = async (
	db: typeof import("../../db.js").db,
): Promise<import("../../../types/anniversary.js").NextAnniversary> => {
	const allDays = await db.select().from(days);
	if (allDays.length === 0) return [];

	// 今日の日付（JST基準、時刻なし）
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
			// 登録日が今日以降の場合のみ対象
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
			// 今月の同じ日を試みる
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
				// 今月分が過ぎていれば来月分を使う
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
			// yearly（nullを含む）: 今年・来年の直近開催日を算出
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
		db,
	);

	return top3.map((c, i) => ({
		...withGenres[i],
		upcoming_date: c.upcoming_date,
		days_until: c.days_until,
	}));
};

/**
 * 記念日リストにジャンル情報を付与する内部ヘルパー
 * @param dayList 記念日リスト
 * @param db Drizzle ORMのDBインスタンス
 * @returns ジャンル付き記念日リスト
 */
const attachGenresToDays = async (
	dayList: Days[],
	db: typeof import("../../db.js").db,
): Promise<DayWithGenres[]> => {
	if (dayList.length === 0) return [];

	// 全ての紐付けを一括取得してから振り分ける
	const allDayGenres = await db
		.select({
			day_id: dayGenres.day_id,
			genre_id: dayGenres.genre_id,
			genre_name: genres.name,
			genre_created_at: genres.created_at,
			genre_updated_at: genres.updated_at,
		})
		.from(dayGenres)
		.innerJoin(genres, eq(dayGenres.genre_id, genres.id));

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
