import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { settings } from "../../../db/schema/common.js";
import {
	mailBlacklist,
	notifiedMails,
	subjectFilters,
} from "../../../db/schema/mail.js";
import { histories, menus } from "../../../db/schema/recipe.js";
import { db } from "../../db.js";
import { fetchMessageDetail, fetchUnreadMessages } from "../../lib/gmail.js";
import { fetchKantoPollenForecast } from "../../lib/pollen.js";
import { createSettingsRepository } from "../../repositories/common/settings.repository.js";
import { createMailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";
import { createNotifiedMailRepository } from "../../repositories/mail/notifiedMail.repository.js";
import { createSubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";
import { createRecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import {
	executeDinnerRecommendationJob,
	executeGmailNotificationJob,
	executeMoneyJob,
	executePollenForecastJob,
} from "./notify.service.js";

vi.mock("../../lib/gmail.js", () => ({
	fetchUnreadMessages: vi.fn(),
	fetchMessageDetail: vi.fn(),
}));

vi.mock("../../lib/pollen.js", () => ({
	fetchKantoPollenForecast: vi.fn(),
	POLLEN_LEVEL_EMOJI: {
		飛散開始前: "⚪",
		少ない: "🟢",
		やや多い: "🟡",
		多い: "🟠",
		非常に多い: "🔴",
		極めて多い: "🆘",
	},
}));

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
		});

		afterEach(async () => {
			await db.delete(histories);
			await db.delete(menus);
		});

		it("候補メニューがない場合 → Slackを呼ばずに executed:false を返す", async () => {
			const result = await executeDinnerRecommendationJob(
				createRecommendationRepository(db),
			);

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

			const result = await executeDinnerRecommendationJob(
				createRecommendationRepository(db),
			);

			expect(result.executed).toBe(false);
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("1ヶ月以上食べていないメニューがある場合 → Slack通知を1回送信して executed:true を返す", async () => {
			await db.insert(menus).values([{ name: "カレーライス" }]);

			const result = await executeDinnerRecommendationJob(
				createRecommendationRepository(db),
			);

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

			const result = await executeDinnerRecommendationJob(
				createRecommendationRepository(db),
			);

			expect(result.executed).toBe(true);
			expect(result.message).toBe("5件の晩御飯おすすめを通知しました");
		});

		it("未食のメニューは「未食」と表示される", async () => {
			await db.insert(menus).values([{ name: "未食メニュー" }]);

			await executeDinnerRecommendationJob(createRecommendationRepository(db));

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

			await executeDinnerRecommendationJob(createRecommendationRepository(db));

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("日前に食べました");
		});
	});

	describe("executeGmailNotificationJob", () => {
		beforeEach(async () => {
			await db.delete(mailBlacklist);
			await db.delete(notifiedMails);
			await db.delete(subjectFilters);
			await db.delete(settings);
		});

		afterEach(async () => {
			await db.delete(notifiedMails);
			await db.delete(mailBlacklist);
			await db.delete(subjectFilters);
			await db.delete(settings);
		});
		it("未読メールがない場合 → Slackを呼ばずに executed:false を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockResolvedValue([]);

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "未読メールはありません",
			});
		});

		it("リフレッシュトークン失効（invalid_grant）の場合 → Slack通知して executed:false を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("invalid_grant"),
			);

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "リフレッシュトークンが失効しています",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("リフレッシュトークン");
			expect(body.text).toContain("再認証");
		});

		it("2回目の invalid_grant → Slack通知を送らずに executed:false を返す", async () => {
			// 1回目の通知でフラグが立っている状態を作る
			await db.insert(settings).values({
				key: "notify.gmail_oauth_error_notified",
				value: "true",
			});
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("invalid_grant"),
			);

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "リフレッシュトークンが失効しています",
			});
			// 2回目はSlackを呼ばない
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("認証回復後（fetchUnreadMessages成功）→ invalid_grant フラグをリセットする", async () => {
			// エラー通知済みフラグが立っている状態を作る
			await db.insert(settings).values({
				key: "notify.gmail_oauth_error_notified",
				value: "true",
			});
			// 未読メールなし（正常復帰）
			vi.mocked(fetchUnreadMessages).mockResolvedValue([]);

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "未読メールはありません",
			});
			// フラグが "false" にリセットされていることを確認
			const flag = await db.select().from(settings).limit(1);
			expect(flag[0]?.value).toBe("false");
		});

		it("invalid_grant 以外のエラーの場合 → エラーをそのままスローする", async () => {
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("network error"),
			);

			await expect(
				executeGmailNotificationJob(
					createSettingsRepository(db),
					createNotifiedMailRepository(db),
					createMailBlacklistRepository(db),
					createSubjectFilterRepository(db),
				),
			).rejects.toThrow("network error");
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("未読メールはあるが新着メールではない場合 → Slackを呼ばずに executed:false を返す", async () => {
			// ここではfetchUnreadMessagesをモックして未読メールがある状態を作る必要がある
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "test-message-id", snippet: "Test email" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "test-message-id",
				subject: "New email",
				from: "sender@example.com",
			});
			// DBにすでに通知済みのメールIDを保存しておく
			await db.insert(notifiedMails).values({
				message_id: "test-message-id",
				notified_at: new Date(),
				from: "sender@example.com",
				subject: "New email",
			});

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "新着メールはありません",
			});
		});

		it("新着未読メールがある場合 → Slack通知を送信して executed:true を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "test-message-id", snippet: "Test email" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "test-message-id",
				subject: "New email",
				from: "sender@example.com",
			});

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: true,
				message:
					"1件の新着メールを通知しました（ブラックリストによりスキップ: 0件）",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("New email");
			expect(body.text).toContain("新着メールがあります");
		});
		it("新着未読メールが複数ある場合 → Slack通知を送信して executed:true を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "test-message-id-1", snippet: "Test email 1" },
				{ id: "test-message-id-2", snippet: "Test email 2" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "test-message-id-1",
				subject: "New email",
				from: "sender@example.com",
			});

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: true,
				message:
					"2件の新着メールを通知しました（ブラックリストによりスキップ: 0件）",
			});
			expect(fetchMock).toHaveBeenCalledTimes(2);
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("New email");
			expect(body.text).toContain("新着メールがあります");
			expect(body.text).toContain("件名: New email");
			expect(body.text).toContain("送信者: sender@example.com");
		});

		it("ブラックリストのアドレスからのメールは通知をスキップしてDBに保存する", async () => {
			await db.insert(mailBlacklist).values({
				email: "blocked@example.com",
				memo: null,
			});
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "blocked-mail-id", snippet: "Blocked email" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "blocked-mail-id",
				subject: "Blocked subject",
				from: "blocked@example.com",
			});

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			// Slackへの通知は行われない
			expect(fetchMock).not.toHaveBeenCalled();
			// ブラックリストスキップ件数が反映されたメッセージが返る
			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "新着メールはありません（ブラックリストによりスキップ: 1件）",
			});
		});

		it("通常メールとブラックリストメールが混在する場合 → 通常メールのみ通知する", async () => {
			await db.insert(mailBlacklist).values({
				email: "blocked@example.com",
				memo: null,
			});
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "normal-mail-id", snippet: "Normal email" },
				{ id: "blocked-mail-id", snippet: "Blocked email" },
			]);
			vi.mocked(fetchMessageDetail)
				.mockResolvedValueOnce({
					id: "normal-mail-id",
					subject: "Normal subject",
					from: "normal@example.com",
				})
				.mockResolvedValueOnce({
					id: "blocked-mail-id",
					subject: "Blocked subject",
					from: "blocked@example.com",
				});

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			// 通常メールの Slack 通知 1 回のみ
			expect(fetchMock).toHaveBeenCalledOnce();
			expect(result).toEqual({
				job: "gmailNotification",
				executed: true,
				message:
					"1件の新着メールを通知しました（ブラックリストによりスキップ: 1件）",
			});
		});

		it("件名フィルターに一致するメールは通知をスキップしてDBに保存する", async () => {
			await db.insert(subjectFilters).values({
				keyword: "SSH key",
				memo: null,
			});
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "filtered-mail-id", snippet: "SSH notification" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "filtered-mail-id",
				subject: "New SSH key added to your account",
				from: "noreply@github.com",
			});

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			// Slackへの通知は行われない
			expect(fetchMock).not.toHaveBeenCalled();
			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "新着メールはありません（ブラックリストによりスキップ: 1件）",
			});
		});

		it("件名フィルターは大文字小文字を区別しない", async () => {
			await db.insert(subjectFilters).values({
				keyword: "github",
				memo: null,
			});
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "filtered-mail-id", snippet: "GitHub notification" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "filtered-mail-id",
				subject: "[GitHub] New pull request",
				from: "noreply@github.com",
			});

			const result = await executeGmailNotificationJob(
				createSettingsRepository(db),
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(fetchMock).not.toHaveBeenCalled();
			expect(result.executed).toBe(false);
		});

		it("invalid_grant時にDB接続エラーが発生 → Slack通知を試みて executed:false を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("invalid_grant"),
			);

			// SettingsRepositoryをモック化してDB接続エラーをシミュレート
			const mockSettingsRepo = {
				findAll: vi.fn(),
				findByKey: vi
					.fn()
					.mockRejectedValue(
						new Error("connection failure during authentication"),
					),
				upsert: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "リフレッシュトークンが失効しています",
			});
			// DB接続エラー時もSlack通知が試みられることを確認
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("リフレッシュトークン");
		});

		it("認証回復後のDB接続エラー → Slack通知が送られず processed:false で続行", async () => {
			// エラー通知済みフラグが立っている状態を作る
			await db.insert(settings).values({
				key: "notify.gmail_oauth_error_notified",
				value: "true",
			});
			vi.mocked(fetchUnreadMessages).mockResolvedValue([]);

			// SettingsRepositoryをモック化してDB接続エラーをシミュレート
			// （2回目の getSettingByKey がエラーになる状況）
			const mockSettingsRepo = {
				findAll: vi.fn(),
				findByKey: vi
					.fn()
					.mockRejectedValue(
						new Error("connection failure during authentication"),
					),
				upsert: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "未読メールはありません",
			});
			// DB接続エラー時もSlack通知は送られない（エラーハンドリング済み）
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("invalid_grant時にDB接続エラーとSlack送信失敗が同時に発生 → エラーログ出力のみ", async () => {
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("invalid_grant"),
			);

			// SettingsRepositoryをモック化
			const mockSettingsRepo = {
				findAll: vi.fn(),
				findByKey: vi
					.fn()
					.mockRejectedValue(
						new Error("connection failure during authentication"),
					),
				upsert: vi.fn(),
			};

			// Slack送信も失敗させる
			fetchMock.mockRejectedValue(new Error("Slack API error"));

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				createNotifiedMailRepository(db),
				createMailBlacklistRepository(db),
				createSubjectFilterRepository(db),
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "リフレッシュトークンが失効しています",
			});
			// エラーが発生してもジョブは正常に完了することを確認
			// Slack通知試行時に失敗してもエラーがスローされない
			expect(fetchMock).toHaveBeenCalledOnce();
		});
	});

	describe("executePollenForecastJob", () => {
		it("予報データを取得できた場合 → Slack通知を送信して executed:true を返す", async () => {
			vi.mocked(fetchKantoPollenForecast).mockResolvedValue({
				dateLabel: "19日(木)",
				entries: [
					{
						prefecture: "東京都",
						city: "千代田区",
						level: "多い",
					},
					{
						prefecture: "神奈川県",
						city: "横浜市",
						level: "非常に多い",
					},
				],
			});

			const result = await executePollenForecastJob();

			expect(result).toEqual({
				job: "pollenForecast",
				executed: true,
				message: "2件の花粉予報を通知しました",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("19日(木)");
			expect(body.text).toContain("東京都");
			expect(body.text).toContain("神奈川県");
		});

		it("予報データが空の場合 → Slackを呼ばずに executed:false を返す", async () => {
			vi.mocked(fetchKantoPollenForecast).mockResolvedValue({
				dateLabel: "19日(木)",
				entries: [],
			});

			const result = await executePollenForecastJob();

			expect(result).toEqual({
				job: "pollenForecast",
				executed: false,
				message: "花粉予報データが取得できませんでした",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("取得失敗時 → Slackを呼ばずに executed:false を返す", async () => {
			vi.mocked(fetchKantoPollenForecast).mockRejectedValue(
				new Error("ネットワークエラー"),
			);

			const result = await executePollenForecastJob();

			expect(result).toEqual({
				job: "pollenForecast",
				executed: false,
				message: "花粉予報の取得に失敗しました: ネットワークエラー",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});
	});
});
