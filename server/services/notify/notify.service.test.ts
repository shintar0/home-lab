import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { histories, menus, stores } from "../../../db/schema/recipe.js";
import { db } from "../../db.js";
import {
	executeDinnerRecommendationJob,
	executeMoneyJob,
} from "./notify.service.js";

describe("notify.service", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.com/test";
		fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.useRealTimers();
		delete process.env.SLACK_WEBHOOK_URL;
	});

	describe("executeMoneyJob", () => {
		it("第二月曜日の場合 → Slack通知を送信して executed:true を返す", async () => {
			// 2026年3月9日 = 月曜日かつ第二週（9日）
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-09T09:00:00"));

			const result = await executeMoneyJob();

			expect(result).toEqual({
				job: "money",
				executed: true,
				message: "先月分の収支入力を通知しました",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("第二月曜日");
		});

		it("第二月曜日でない場合（通常の月曜日）→ Slackを呼ばずに executed:false を返す", async () => {
			// 2026年3月2日 = 月曜日だが第一週（2日）
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-02T09:00:00"));

			const result = await executeMoneyJob();

			expect(result).toEqual({
				job: "money",
				executed: false,
				message: "今日は毎月第二月曜日ではありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("月曜日以外の場合 → Slackを呼ばずに executed:false を返す", async () => {
			// 2026年3月3日 = 火曜日
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-03T09:00:00"));

			const result = await executeMoneyJob();

			expect(result).toEqual({
				job: "money",
				executed: false,
				message: "今日は毎月第二月曜日ではありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});
	});

	describe("executeDinnerRecommendationJob", () => {
		beforeEach(async () => {
			// レシピ関連テーブルをクリア（FK制約の順序に注意）
			await db.delete(histories);
			await db.delete(menus);
			await db.delete(stores);
		});

		afterEach(async () => {
			await db.delete(histories);
			await db.delete(menus);
			await db.delete(stores);
		});

		it("候補メニューがない場合 → Slackを呼ばずに executed:false を返す", async () => {
			const result = await executeDinnerRecommendationJob();

			expect(result).toEqual({
				job: "dinnerRecommendation",
				executed: false,
				message: "おすすめできるメニューがありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("全メニューが1ヶ月以内に食べられている場合 → executed:false を返す", async () => {
			const menuRows = await db
				.insert(menus)
				.values([{ name: "最近のメニュー" }])
				.returning();

			const yesterday = new Date();
			yesterday.setDate(yesterday.getDate() - 1);
			await db.insert(histories).values({
				menu_id: menuRows[0].id,
				ate_date: yesterday.toISOString().split("T")[0],
				meal_type: "dinner",
			});

			const result = await executeDinnerRecommendationJob();

			expect(result.executed).toBe(false);
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("1ヶ月以上食べていないメニューがある場合 → Slack通知を1回送信して executed:true を返す", async () => {
			await db.insert(menus).values([{ name: "カレーライス" }]);

			const result = await executeDinnerRecommendationJob();

			expect(result).toEqual({
				job: "dinnerRecommendation",
				executed: true,
				message: "1件の晩御飯おすすめを通知しました",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("カレーライス");
			expect(body.text).toContain("今夜のおすすめ晩御飯");
		});

		it("候補が5件以上ある場合 → 最大5件を通知する", async () => {
			await db
				.insert(menus)
				.values([
					{ name: "メニュー1" },
					{ name: "メニュー2" },
					{ name: "メニュー3" },
					{ name: "メニュー4" },
					{ name: "メニュー5" },
					{ name: "メニュー6" },
				]);

			const result = await executeDinnerRecommendationJob();

			expect(result.executed).toBe(true);
			expect(result.message).toBe("5件の晩御飯おすすめを通知しました");
		});

		it("未食のメニューは「未食」と表示される", async () => {
			await db.insert(menus).values([{ name: "未食メニュー" }]);

			await executeDinnerRecommendationJob();

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("未食");
		});

		it("最後に食べてから日数が経過しているメニューは日数付きで表示される", async () => {
			const menuRows = await db
				.insert(menus)
				.values([{ name: "古いメニュー" }])
				.returning();

			const sixtyOneDaysAgo = new Date();
			sixtyOneDaysAgo.setDate(sixtyOneDaysAgo.getDate() - 61);
			await db.insert(histories).values({
				menu_id: menuRows[0].id,
				ate_date: sixtyOneDaysAgo.toISOString().split("T")[0],
				meal_type: "dinner",
			});

			await executeDinnerRecommendationJob();

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("日前に食べました");
		});
	});
});
