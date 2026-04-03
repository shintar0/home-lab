import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dayGenres, days } from "../../../db/schema/anniversary.js";
import { children } from "../../../db/schema/growth.js";
import { histories, menus, stores } from "../../../db/schema/recipe.js";
import { db } from "../../db.js";
import {
	executeGmailNotificationJob,
	executeMoneyJob,
	executePollenForecastJob,
} from "../../services/notify/notify.service.js";
import {
	runDaily0900Jobs,
	runDaily1200Jobs,
	runDaily1800Jobs,
	sendMinutelyNotification,
} from "./notify.controller.js";

// moneyジョブは実行日（第二月曜日）に依存するため、controllerテストではデフォルトを未実行で固定する
// gmailJobはGmail APIへの外部通信を伴うためモックに置き換える
// pollenJobはtenki.jpへの外部通信を伴うためモックに置き換える
vi.mock("../../services/notify/notify.service.js", async () => {
	const actual = await vi.importActual<
		typeof import("../../services/notify/notify.service.js")
	>("../../services/notify/notify.service.js");
	return {
		...actual,
		executeMoneyJob: vi.fn().mockResolvedValue({
			job: "money",
			executed: false,
			message: "今日は毎月第二月曜日ではありません",
		}),
		executeGmailNotificationJob: vi.fn().mockResolvedValue({
			job: "gmailNotification",
			executed: false,
			message: "未読メールはありません",
		}),
		executePollenForecastJob: vi.fn().mockResolvedValue({
			job: "pollenForecast",
			executed: false,
			message: "テストのため未実行",
		}),
	};
});

describe("notify.controller", () => {
	const originalWebhookUrl = process.env.SLACK_WEBHOOK_URL;
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.com/test";
		// Slack への外部通信のみモック（インフラ依存のため）
		fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);

		// FK制約に合わせた順序でテーブルをクリア
		await db.delete(dayGenres);
		await db.delete(days);
		await db.delete(children);
	});

	afterEach(async () => {
		process.env.SLACK_WEBHOOK_URL = originalWebhookUrl;
		vi.unstubAllGlobals();
		await db.delete(dayGenres);
		await db.delete(days);
		await db.delete(children);
	});

	/** 今日から指定日数前の誕生日を返すヘルパー */
	const birthdateBeforeDays = (n: number): Date => {
		const d = new Date();
		d.setHours(0, 0, 0, 0);
		d.setDate(d.getDate() - n);
		return d;
	};

	/** 今日から指定月数前の誕生日を返すヘルパー */
	const birthdateBeforeMonths = (n: number): Date => {
		const d = new Date();
		d.setHours(0, 0, 0, 0);
		d.setMonth(d.getMonth() - n);
		return d;
	};

	describe("runDaily0900Jobs", () => {
		it("3ジョブの結果が配列で返る", async () => {
			const results = await runDaily0900Jobs();
			expect(results).toHaveLength(3);
			// 順序の確認
			expect(results[0].job).toBe("anniversary");
			expect(results[1].job).toBe("money");
			expect(results[2].job).toBe("growth");
		});

		it("第二月曜日の場合 → money は executed:true を返す", async () => {
			vi.mocked(executeMoneyJob).mockResolvedValueOnce({
				job: "money",
				executed: true,
				message: "先月分の収支入力を通知しました",
			});
			const results = await runDaily0900Jobs();
			expect(results[1]).toEqual({
				job: "money",
				executed: true,
				message: "先月分の収支入力を通知しました",
			});
		});

		it("今日の記念日がない場合 → anniversary は executed:false でSlackは呼ばない", async () => {
			const results = await runDaily0900Jobs();
			expect(results[0]).toEqual({
				job: "anniversary",
				executed: false,
				message: "今日の記念日はありません",
			});
			// growthの対象もないのでSlackは呼ばれない
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("今日の記念日が1件ある場合 → Slack通知を1回送信", async () => {
			const todayDate = new Date().toLocaleDateString("sv-SE", {
				timeZone: "Asia/Tokyo",
			});
			await db.insert(days).values({ date: todayDate, name: "テスト記念日" });

			const results = await runDaily0900Jobs();
			expect(results[0]).toEqual({
				job: "anniversary",
				executed: true,
				message: "1件の記念日を通知しました",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("テスト記念日");
		});

		it("今日の記念日が複数ある場合 → 全件まとめて1回のみ通知", async () => {
			const todayDate = new Date().toLocaleDateString("sv-SE", {
				timeZone: "Asia/Tokyo",
			});
			await db.insert(days).values([
				{ date: todayDate, name: "記念日A" },
				{ date: todayDate, name: "記念日B" },
			]);

			const results = await runDaily0900Jobs();
			expect(results[0].executed).toBe(true);
			expect(results[0].message).toBe("2件の記念日を通知しました");
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("記念日A");
			expect(body.text).toContain("記念日B");
		});

		it("SLACK_WEBHOOK_URL が未設定の場合 → エラーをthrow", async () => {
			delete process.env.SLACK_WEBHOOK_URL;
			const todayDate = new Date().toLocaleDateString("sv-SE", {
				timeZone: "Asia/Tokyo",
			});
			await db.insert(days).values({ date: todayDate, name: "記念日" });

			await expect(runDaily0900Jobs()).rejects.toThrow();
		});

		it("Slack送信が失敗した場合 → エラーをthrow", async () => {
			fetchMock.mockResolvedValue({ ok: false, status: 400 });
			const todayDate = new Date().toLocaleDateString("sv-SE", {
				timeZone: "Asia/Tokyo",
			});
			await db.insert(days).values({ date: todayDate, name: "記念日" });

			await expect(runDaily0900Jobs()).rejects.toThrow();
		});

		describe("growthジョブ", () => {
			it("子供データがない場合 → executed:false でSlackは呼ばない", async () => {
				const results = await runDaily0900Jobs();
				expect(results[2]).toEqual({
					job: "growth",
					executed: false,
					message: "子供のデータがありません",
				});
			});

			it("1歳の誕生日を迎える子供がいる場合 → Slack通知を送信", async () => {
				await db.insert(children).values({
					name: "テスト太郎",
					birth_date: birthdateBeforeMonths(12),
					sex: "male",
				});
				const results = await runDaily0900Jobs();
				expect(results[2]).toMatchObject({
					job: "growth",
					executed: true,
					message: "テスト太郎の1歳の誕生日を通知しました",
				});
				const growthCall = fetchMock.mock.calls.find((call) =>
					JSON.parse(call[1].body).text.includes("1歳"),
				);
				expect(growthCall).toBeDefined();
				if (!growthCall) return;
				const body = JSON.parse(growthCall[1].body);
				expect(body.text).toContain("テスト太郎");
				expect(body.text).toContain("くん");
			});

			it("生後50日の子供（男）がいる場合 → Slack通知を送信", async () => {
				await db.insert(children).values({
					name: "テスト太郎",
					birth_date: birthdateBeforeDays(50),
					sex: "male",
				});

				const results = await runDaily0900Jobs();
				expect(results[2]).toMatchObject({
					job: "growth",
					executed: true,
					message: "テスト太郎の生後50日を通知しました",
				});
				const growthCall = fetchMock.mock.calls.find((call) =>
					JSON.parse(call[1].body).text.includes("50日"),
				);
				expect(growthCall).toBeDefined();
				if (!growthCall) return; // 型安全のためのガード
				const body = JSON.parse(growthCall[1].body);
				expect(body.text).toContain("テスト太郎");
				expect(body.text).toContain("くん");
			});

			it("生後2ヶ月の子供（女）がいる場合 → Slack通知を送信", async () => {
				// 2ヶ月前の誕生日は経過日数が ~59〜62日でtargetDaysに含まれないため、月数通知が発火する
				await db.insert(children).values({
					name: "テスト花子",
					birth_date: birthdateBeforeMonths(2),
					sex: "female",
				});

				const results = await runDaily0900Jobs();
				expect(results[2]).toMatchObject({
					job: "growth",
					executed: true,
					message: "テスト花子の生後2ヶ月を通知しました",
				});
				const growthCall = fetchMock.mock.calls.find((call) =>
					JSON.parse(call[1].body).text.includes("ヶ月"),
				);
				expect(growthCall).toBeDefined();
				if (!growthCall) return; // 型安全のためのガード
				const body = JSON.parse(growthCall[1].body);
				expect(body.text).toContain("テスト花子");
				expect(body.text).toContain("ちゃん");
			});

			it("マイルストーンに該当しない子供のみ → executed:false", async () => {
				// 生後2日: targetDays に含まれず、かつ誕生日当日でもないため月数通知も発火しない
				await db.insert(children).values({
					name: "テスト次郎",
					birth_date: birthdateBeforeDays(2),
					sex: "male",
				});

				const results = await runDaily0900Jobs();
				expect(results[2]).toEqual({
					job: "growth",
					executed: false,
					message: "今日のお祝い対象はありません",
				});
			});

			it("複数の子供がいる場合 → マイルストーンに該当した最初の子供のみ通知", async () => {
				// 1人目: 生後2日（対象外）、2人目: 生後50日（対象）
				await db.insert(children).values([
					{
						name: "対象外の子",
						birth_date: birthdateBeforeDays(2),
						sex: "male",
					},
					{
						name: "対象の子",
						birth_date: birthdateBeforeDays(50),
						sex: "female",
					},
				]);

				const results = await runDaily0900Jobs();
				expect(results[2].executed).toBe(true);
				expect(results[2].message).toContain("対象の子");
				const growthCalls = fetchMock.mock.calls.filter((call) =>
					JSON.parse(call[1].body).text.includes("日"),
				);
				expect(growthCalls).toHaveLength(1);
			});
		});
	});

	describe("sendMinutelyNotification", () => {
		it("正常に完了する（例外なし）", async () => {
			await expect(sendMinutelyNotification()).resolves.toBeUndefined();
		});

		it("executeGmailNotificationJob が1回呼ばれる", async () => {
			vi.mocked(executeGmailNotificationJob).mockClear();
			await sendMinutelyNotification();
			expect(executeGmailNotificationJob).toHaveBeenCalledOnce();
		});
	});

	describe("runDaily1200Jobs", () => {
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

		it("1ジョブの結果が配列で返る", async () => {
			const results = await runDaily1200Jobs();
			expect(results).toHaveLength(1);
			expect(results[0].job).toBe("dinnerRecommendation");
		});

		it("候補メニューがない場合 → executed:false でSlackは呼ばない", async () => {
			const results = await runDaily1200Jobs();
			expect(results[0]).toEqual({
				job: "dinnerRecommendation",
				executed: false,
				message: "おすすめできるメニューがありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("おすすめメニューがある場合 → Slack通知を1回送信して executed:true", async () => {
			await db.insert(menus).values([{ name: "カレーライス" }]);

			const results = await runDaily1200Jobs();
			expect(results[0].executed).toBe(true);
			expect(results[0].message).toBe("1件の晩御飯おすすめを通知しました");
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("カレーライス");
		});

		it("SLACK_WEBHOOK_URL が未設定の場合 → エラーをthrow", async () => {
			delete process.env.SLACK_WEBHOOK_URL;
			await db.insert(menus).values([{ name: "カレーライス" }]);

			await expect(runDaily1200Jobs()).rejects.toThrow();
		});

		it("Slack送信が失敗した場合 → エラーをthrow", async () => {
			fetchMock.mockResolvedValue({ ok: false, status: 400 });
			await db.insert(menus).values([{ name: "カレーライス" }]);

			await expect(runDaily1200Jobs()).rejects.toThrow();
		});
	});

	describe("runDaily1800Jobs", () => {
		it("1ジョブの結果が配列で返る", async () => {
			const results = await runDaily1800Jobs();
			expect(results).toHaveLength(1);
			expect(results[0].job).toBe("pollenForecast");
		});

		it("executePollenForecastJob が1回呼ばれる", async () => {
			vi.mocked(executePollenForecastJob).mockClear();
			await runDaily1800Jobs();
			expect(executePollenForecastJob).toHaveBeenCalledOnce();
		});
	});
});
