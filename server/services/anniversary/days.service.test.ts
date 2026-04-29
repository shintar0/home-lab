import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { DaysRepository } from "../../repositories/anniversary/days.repository.js";
import {
	createAnniversaryDay,
	deleteAnniversaryDay,
	getAnniversaryDayById,
	getAnniversaryDays,
	getAnniversaryDaysByMonth,
	getNextAnniversaryDay,
	getTodayAnniversaryDays,
	updateAnniversaryDay,
} from "./days.service.js";

const makeDay = (
	overrides: Partial<{
		id: number;
		date: string;
		name: string;
		end_date: string | null;
		repeat_type: string | null;
		event_type: string;
		memo: string | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	date: "2024-06-15",
	name: "テスト記念日",
	end_date: null,
	repeat_type: null,
	event_type: "anniversary",
	memo: null,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

const makeGenreJoinRow = (dayId = 1) => ({
	day_id: dayId,
	genre_id: 10,
	genre_name: "家族",
	genre_created_at: new Date("2024-01-01T00:00:00.000Z"),
	genre_updated_at: new Date("2024-01-01T00:00:00.000Z"),
});

const mockRepo = (overrides: Partial<DaysRepository> = {}): DaysRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeDay()),
	create: vi.fn().mockResolvedValue(makeDay()),
	update: vi.fn().mockResolvedValue(makeDay()),
	delete: vi.fn().mockResolvedValue(true),
	findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
	...overrides,
});

// ----------------------------------------------------------------
// getAnniversaryDays
// ----------------------------------------------------------------
describe("getAnniversaryDays", () => {
	it("全記念日をジャンル付きで返す", async () => {
		const day = makeDay({ id: 1 });
		const joinRow = makeGenreJoinRow(1);
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([day]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([joinRow]),
		});
		const result = await getAnniversaryDays(repo);
		expect(result).toHaveLength(1);
		expect(result[0].day.name).toBe("テスト記念日");
		expect(result[0].genres).toHaveLength(1);
		expect(result[0].genres[0].name).toBe("家族");
	});

	it("記念日がない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getAnniversaryDays(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getAnniversaryDaysByMonth
// ----------------------------------------------------------------
describe("getAnniversaryDaysByMonth", () => {
	it("yearly（null）: 月が一致する記念日を返す", async () => {
		const junDay = makeDay({ date: "2023-06-10", repeat_type: null });
		const julDay = makeDay({ id: 2, date: "2023-07-10", repeat_type: null });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([junDay, julDay]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getAnniversaryDaysByMonth(6, 2024, repo);
		expect(result).toHaveLength(1);
		expect(result[0].day.date).toBe("2023-06-10");
	});

	it("yearly: 年指定で月が一致すれば毎年表示される", async () => {
		const day = makeDay({ date: "2020-06-15", repeat_type: "yearly" });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([day]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getAnniversaryDaysByMonth(6, 2024, repo);
		expect(result).toHaveLength(1);
	});

	it("monthly: 毎月表示されるため月問わず返す", async () => {
		const day = makeDay({ date: "2024-01-20", repeat_type: "monthly" });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([day]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getAnniversaryDaysByMonth(6, 2024, repo);
		expect(result).toHaveLength(1);
	});

	it("none: 月と年が完全一致する場合のみ返す", async () => {
		const matchDay = makeDay({ date: "2024-06-15", repeat_type: "none" });
		const mismatchDay = makeDay({
			id: 2,
			date: "2023-06-15",
			repeat_type: "none",
		});
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([matchDay, mismatchDay]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getAnniversaryDaysByMonth(6, 2024, repo);
		expect(result).toHaveLength(1);
		expect(result[0].day.date).toBe("2024-06-15");
	});

	it("結果が日付の日付順（昇順）でソートされる", async () => {
		const day20 = makeDay({ id: 1, date: "2024-06-20" });
		const day05 = makeDay({ id: 2, date: "2024-06-05" });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([day20, day05]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getAnniversaryDaysByMonth(6, 2024, repo);
		expect(result[0].day.date).toBe("2024-06-05");
		expect(result[1].day.date).toBe("2024-06-20");
	});
});

// ----------------------------------------------------------------
// getAnniversaryDayById
// ----------------------------------------------------------------
describe("getAnniversaryDayById", () => {
	it("指定IDの記念日をジャンル付きで返す", async () => {
		const day = makeDay({ id: 3, name: "結婚記念日" });
		const joinRow = makeGenreJoinRow(3);
		const repo = mockRepo({
			findById: vi.fn().mockResolvedValue(day),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([joinRow]),
		});
		const result = await getAnniversaryDayById(3, repo);
		expect(result.day.name).toBe("結婚記念日");
		expect(result.genres[0].id).toBe(10);
	});

	it("見つからない場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getAnniversaryDayById(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// createAnniversaryDay
// ----------------------------------------------------------------
describe("createAnniversaryDay", () => {
	it("作成された記念日を返す", async () => {
		const created = makeDay({ name: "新規記念日" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(created) });
		const result = await createAnniversaryDay(
			{
				date: "2024-06-15",
				name: "新規記念日",
				end_date: null,
				repeat_type: null,
				event_type: "anniversary",
				memo: null,
			},
			repo,
		);
		expect(result.name).toBe("新規記念日");
	});
});

// ----------------------------------------------------------------
// updateAnniversaryDay
// ----------------------------------------------------------------
describe("updateAnniversaryDay", () => {
	it("更新された記念日を返す", async () => {
		const updated = makeDay({ name: "更新済み記念日" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(updated) });
		const result = await updateAnniversaryDay(
			1,
			{
				date: "2024-06-15",
				name: "更新済み記念日",
				end_date: null,
				repeat_type: null,
				event_type: "anniversary",
				memo: null,
			},
			repo,
		);
		expect(result.name).toBe("更新済み記念日");
	});

	it("Repositoryがundefinedを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updateAnniversaryDay(
				999,
				{
					date: "2024-06-15",
					name: "x",
					end_date: null,
					repeat_type: null,
					event_type: "anniversary",
					memo: null,
				},
				repo,
			),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteAnniversaryDay
// ----------------------------------------------------------------
describe("deleteAnniversaryDay", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteAnniversaryDay(1, repo)).resolves.toBeUndefined();
	});

	it("Repositoryがfalseを返した場合はNotFoundErrorをスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteAnniversaryDay(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// getTodayAnniversaryDays（日付依存 → vi.useFakeTimers）
// ----------------------------------------------------------------
describe("getTodayAnniversaryDays", () => {
	// JST基準で 2024-06-15 になる時刻（UTC 03:00 = JST 12:00）
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2024-06-15T03:00:00.000Z"));
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("yearly（null）: 今日の月日と一致する記念日を返す", async () => {
		const todayDay = makeDay({ date: "2023-06-15", repeat_type: null });
		const otherDay = makeDay({ id: 2, date: "2023-06-16", repeat_type: null });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([todayDay, otherDay]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getTodayAnniversaryDays(repo);
		expect(result).toHaveLength(1);
		expect(result[0].day.date).toBe("2023-06-15");
	});

	it("monthly: 今日の日付（日）と一致する記念日を返す", async () => {
		const monthlyDay = makeDay({
			id: 2,
			date: "2024-01-15",
			repeat_type: "monthly",
		});
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([monthlyDay]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getTodayAnniversaryDays(repo);
		expect(result).toHaveLength(1);
	});

	it("none: 年月日が完全一致する場合のみ返す", async () => {
		const exactDay = makeDay({ date: "2024-06-15", repeat_type: "none" });
		const otherYearDay = makeDay({
			id: 2,
			date: "2023-06-15",
			repeat_type: "none",
		});
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([exactDay, otherYearDay]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getTodayAnniversaryDays(repo);
		expect(result).toHaveLength(1);
		expect(result[0].day.date).toBe("2024-06-15");
	});

	it("一致する記念日がない場合は空配列を返す", async () => {
		const repo = mockRepo({
			findAll: vi
				.fn()
				.mockResolvedValue([
					makeDay({ date: "2024-06-16", repeat_type: "none" }),
				]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getTodayAnniversaryDays(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getNextAnniversaryDay（日付依存 → vi.useFakeTimers）
// ----------------------------------------------------------------
describe("getNextAnniversaryDay", () => {
	// JST基準で 2024-06-15 になる時刻
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2024-06-15T03:00:00.000Z"));
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("記念日がない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getNextAnniversaryDay(repo);
		expect(result).toEqual([]);
	});

	it("yearly: 今日以降の記念日を今年として返す", async () => {
		// 2024-06-16（明日）→ days_until=1
		const tomorrow = makeDay({ date: "2020-06-16", repeat_type: "yearly" });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([tomorrow]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getNextAnniversaryDay(repo);
		expect(result).toHaveLength(1);
		expect(result[0].upcoming_date).toBe("2024-06-16");
		expect(result[0].days_until).toBe(1);
	});

	it("yearly: 今日の記念日はdays_until=0で返す", async () => {
		const todayEvent = makeDay({ date: "2020-06-15", repeat_type: "yearly" });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([todayEvent]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getNextAnniversaryDay(repo);
		expect(result[0].days_until).toBe(0);
		expect(result[0].upcoming_date).toBe("2024-06-15");
	});

	it("yearly: 今年分が過去の場合は来年の日付を返す", async () => {
		// 2024-06-14（昨日）→ 来年2025-06-14
		const pastEvent = makeDay({ date: "2020-06-14", repeat_type: "yearly" });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([pastEvent]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getNextAnniversaryDay(repo);
		expect(result[0].upcoming_date).toBe("2025-06-14");
		expect(result[0].days_until).toBeGreaterThan(0);
	});

	it("none: 未来の記念日のみ返し、過去の記念日は含まない", async () => {
		const future = makeDay({ date: "2024-06-20", repeat_type: "none" });
		const past = makeDay({ id: 2, date: "2024-06-10", repeat_type: "none" });
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([future, past]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getNextAnniversaryDay(repo);
		expect(result).toHaveLength(1);
		expect(result[0].upcoming_date).toBe("2024-06-20");
	});

	it("最大3件まで近い順に返す", async () => {
		const days = [
			makeDay({ id: 1, date: "2024-06-17", repeat_type: "none" }),
			makeDay({ id: 2, date: "2024-06-18", repeat_type: "none" }),
			makeDay({ id: 3, date: "2024-06-19", repeat_type: "none" }),
			makeDay({ id: 4, date: "2024-06-20", repeat_type: "none" }),
		];
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue(days),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([]),
		});
		const result = await getNextAnniversaryDay(repo);
		expect(result).toHaveLength(3);
		expect(result[0].upcoming_date).toBe("2024-06-17");
		expect(result[2].upcoming_date).toBe("2024-06-19");
	});

	it("ジャンル情報が付与される", async () => {
		const day = makeDay({ id: 1, date: "2024-06-16", repeat_type: "none" });
		const joinRow = makeGenreJoinRow(1);
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([day]),
			findAllDayGenresWithGenre: vi.fn().mockResolvedValue([joinRow]),
		});
		const result = await getNextAnniversaryDay(repo);
		expect(result[0].genres).toHaveLength(1);
		expect(result[0].genres[0].name).toBe("家族");
	});
});
