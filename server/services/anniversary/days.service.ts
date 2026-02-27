import { eq } from "drizzle-orm";
import { dayGenres, days, genres } from "../../../db/schema/anniversary.js";
import type { Days, DayWithGenres } from "../../../types/anniversary.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/**
 * [一覧取得] 全記念日をジャンル付きで取得
 * @param db Drizzle ORMのDBインスタンス
 * @return 全記念日の配列（ジャンル付き）
 */
export const getAnniversaryDays = async (
	db: typeof import("../../db").db,
): Promise<DayWithGenres[]> => {
	const allDays = await db.select().from(days).orderBy(days.date);
	return await attachGenresToDays(allDays, db);
};

/**
 * [月別取得] 指定月の記念日をジャンル付きで取得
 * @param month 月（1-12）
 * @param db Drizzle ORMのDBインスタンス
 * @return 指定月の記念日の配列（ジャンル付き）
 */
export const getAnniversaryDaysByMonth = async (
	month: number,
	db: typeof import("../../db").db,
): Promise<DayWithGenres[]> => {
	// dateカラムは文字列形式（YYYY-MM-DD）のため、月部分を抽出して比較する
	const allDays = await db.select().from(days);
	const filteredDays = allDays
		.filter((day) => {
			const m = new Date(day.date).getMonth() + 1;
			return m === month;
		})
		.sort((a, b) => a.date.localeCompare(b.date));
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
	db: typeof import("../../db").db,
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
	db: typeof import("../../db").db,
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
	db: typeof import("../../db").db,
): Promise<Days> => {
	const result = await db
		.update(days)
		.set({
			date: newDay.date,
			name: newDay.name,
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
	db: typeof import("../../db").db,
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
 * DBに登録された年は問わず、月・日が一致するものを返す
 * @param db Drizzle ORMのDBインスタンス
 * @return 今日の記念日配列（ジャンル付き）。該当なしの場合は空配列
 */
export const getTodayAnniversaryDays = async (
	db: typeof import("../../db").db,
): Promise<DayWithGenres[]> => {
	const todayStr = new Date().toISOString().split("T")[0];
	const [, todayMm, todayDd] = todayStr.split("-");

	const allDays = await db.select().from(days);
	// 月・日が今日と一致するものだけ抽出（登録年は問わない）
	const todayDays = allDays.filter((day) => {
		const [, mm, dd] = day.date.split("-");
		return mm === todayMm && dd === todayDd;
	});

	return await attachGenresToDays(todayDays, db);
};

/**
 * [上佭3件取得] 今日以降の記念日を近い順に最大㌁3件取得（ジャンル付き）
 * 登録されている月日を基に今年・来年の直近開催日を算出し、近い順に並べて返す
 * @param db Drizzle ORMのDBインスタンス
 * @return 近い順に最大3件の記念日配列（登録なしの場合は空配列）
 */
export const getNextAnniversaryDay = async (
	db: typeof import("../../db").db,
): Promise<import("../../../types/anniversary.js").NextAnniversary> => {
	const allDays = await db.select().from(days);
	if (allDays.length === 0) return [];

	// 今日の日付（時刻なし）
	const todayStr = new Date().toISOString().split("T")[0];
	const today = new Date(`${todayStr}T00:00:00`);

	type Candidate = {
		day: (typeof allDays)[number];
		upcoming_date: string;
		days_until: number;
	};

	const candidates: Candidate[] = [];

	for (const day of allDays) {
		// 登録日から月・日だけ抽出
		const [, mm, dd] = day.date.split("-");
		const thisYear = today.getFullYear();

		// 今年の開催日を試みる
		const thisYearDate = new Date(`${thisYear}-${mm}-${dd}T00:00:00`);
		// Dateが無効（2/29など）になる場合はスキップ
		if (Number.isNaN(thisYearDate.getTime())) continue;

		const daysUntilThisYear = Math.round(
			(thisYearDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
		);

		if (daysUntilThisYear >= 0) {
			candidates.push({
				day,
				upcoming_date: `${thisYear}-${mm}-${dd}`,
				days_until: daysUntilThisYear,
			});
		} else {
			// 今年分が過ぎていれば来年分を使う
			const nextYearDate = new Date(`${thisYear + 1}-${mm}-${dd}T00:00:00`);
			if (Number.isNaN(nextYearDate.getTime())) continue;
			const daysUntilNextYear = Math.round(
				(nextYearDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
			);
			candidates.push({
				day,
				upcoming_date: `${thisYear + 1}-${mm}-${dd}`,
				days_until: daysUntilNextYear,
			});
		}
	}

	if (candidates.length === 0) return [];

	// 残り日数で昇順ソートし「近い順に3件」を取出す
	candidates.sort((a, b) => a.days_until - b.days_until);
	const top3 = candidates.slice(0, 3);

	const withGenres = await attachGenresToDays(
		top3.map((c) => c.day),
		db,
	);

	// genres付きの元データに upcoming_date と days_until をマージして返す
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
	db: typeof import("../../db").db,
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
