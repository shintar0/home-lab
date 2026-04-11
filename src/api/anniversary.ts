import type {
	DayGenres,
	Days,
	DayWithGenres,
	Genres,
	NextAnniversary,
} from "../../types/anniversary";
import { request } from "./client";

/**
 * 今日以降の最も近い記念日を取得
 *
 * @returns 直近の記念日（ジャンル付き＋残り日数）、なければnull
 */
export const getNextAnniversary = async (): Promise<NextAnniversary> => {
	return request<NextAnniversary>("/anniversary/next");
};

/**
 * 全記念日を取得（ジャンル付き）
 *
 * @returns 記念日の配列（ジャンル付き）
 */
export const getDays = async (): Promise<DayWithGenres[]> => {
	return request<DayWithGenres[]>("/anniversary/days");
};

/**
 * 指定月・年の記念日を取得（ジャンル付き）
 *
 * @param month 月（1-12）
 * @param year 年
 * @returns 指定月の記念日の配列（ジャンル付き）
 */
export const getDaysByMonth = async (
	month: number,
	year: number,
): Promise<DayWithGenres[]> => {
	return request<DayWithGenres[]>(
		`/anniversary/days/month/${month}?year=${year}`,
	);
};

/**
 * 指定IDの記念日を取得（ジャンル付き）
 *
 * @param id 記念日ID
 * @returns 記念日（ジャンル付き）
 */
export const getDayById = async (id: number): Promise<DayWithGenres> => {
	return request<DayWithGenres>(`/anniversary/days/${id}`);
};

/**
 * 記念日を新規登録
 *
 * @param data 記念日データ（日付・名前）
 * @returns 登録された記念日
 */
export const createDay = async (
	data: Omit<Days, "id" | "created_at" | "updated_at">,
): Promise<Days> => {
	return request<Days>("/anniversary/days", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 記念日を更新
 *
 * @param id 記念日ID
 * @param data 更新する記念日データ
 * @returns 更新された記念日
 */
export const updateDay = async (
	id: number,
	data: Omit<Days, "id" | "created_at" | "updated_at">,
): Promise<Days> => {
	return request<Days>(`/anniversary/days/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * 記念日を削除（関連するジャンル紐付けも削除）
 *
 * @param id 記念日ID
 */
export const deleteDay = async (id: number): Promise<void> => {
	return request<void>(`/anniversary/days/${id}`, { method: "DELETE" });
};

/**
 * 全ジャンルを取得
 *
 * @returns ジャンルの配列
 */
export const getGenres = async (): Promise<Genres[]> => {
	return request<Genres[]>("/anniversary/genres");
};

/**
 * ジャンルを新規登録
 *
 * @param data ジャンルデータ（名前）
 * @returns 登録されたジャンル
 */
export const createGenre = async (
	data: Omit<Genres, "id" | "created_at" | "updated_at">,
): Promise<Genres> => {
	return request<Genres>("/anniversary/genres", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 指定記念日のジャンル紐付け一覧を取得（junction table の id を含む）
 *
 * @param dayId 記念日ID
 * @returns ジャンル紐付けの配列（deleteDayGenre に必要な id を含む）
 */
export const getDayGenres = async (dayId: number): Promise<DayGenres[]> => {
	return request<DayGenres[]>(`/anniversary/days/${dayId}/genres`);
};

/**
 * 記念日とジャンルを紐付け
 *
 * @param data 紐付けデータ（day_id, genre_id）
 * @returns 作成された紐付け
 */
export const createDayGenre = async (
	data: Omit<DayGenres, "id" | "created_at" | "updated_at">,
): Promise<DayGenres> => {
	return request<DayGenres>("/anniversary/day-genres", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * 記念日とジャンルの紐付けを削除
 *
 * @param id 紐付けID
 */
export const deleteDayGenre = async (id: number): Promise<void> => {
	return request<void>(`/anniversary/day-genres/${id}`, { method: "DELETE" });
};
