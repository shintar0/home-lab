import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchMessageDetail, fetchUnreadMessages } from "../../lib/gmail.js";
import { fetchKantoPollenForecast } from "../../lib/pollen.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import type { MailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";
import type { NotifiedMailRepository } from "../../repositories/mail/notifiedMail.repository.js";
import type { SubjectFilterRepository } from "../../repositories/mail/subjectFilter.repository.js";
import type { RecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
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
		it("候補メニューがない場合 → Slackを呼ばずに executed:false を返す", async () => {
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([]),
			};

			const result = await executeDinnerRecommendationJob(
				mockRecommendationRepo,
			);

			expect(result).toEqual({
				job: "dinnerRecommendation",
				executed: false,
				message: "おすすめできるメニューがありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("全メニューが1ヶ月以内に食べられている場合 → executed:false を返す", async () => {
			const yesterday = new Date();
			yesterday.setDate(yesterday.getDate() - 1);
			const yesterdayStr = yesterday.toISOString().split("T")[0];

			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([
					{
						menu_id: 1,
						menu_name: "最近のメニュー",
						last_ate_date: yesterdayStr,
					},
				]),
			};

			const result = await executeDinnerRecommendationJob(
				mockRecommendationRepo,
			);

			expect(result.executed).toBe(false);
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("1ヶ月以上食べていないメニューがある場合 → Slack通知を1回送信して executed:true を返す", async () => {
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([
					{
						menu_id: 1,
						menu_name: "カレーライス",
						last_ate_date: null,
					},
				]),
			};

			const result = await executeDinnerRecommendationJob(
				mockRecommendationRepo,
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
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([
					{ menu_id: 1, menu_name: "メニュー1", last_ate_date: null },
					{ menu_id: 2, menu_name: "メニュー2", last_ate_date: null },
					{ menu_id: 3, menu_name: "メニュー3", last_ate_date: null },
					{ menu_id: 4, menu_name: "メニュー4", last_ate_date: null },
					{ menu_id: 5, menu_name: "メニュー5", last_ate_date: null },
					{ menu_id: 6, menu_name: "メニュー6", last_ate_date: null },
				]),
			};

			const result = await executeDinnerRecommendationJob(
				mockRecommendationRepo,
			);

			expect(result.executed).toBe(true);
			expect(result.message).toBe("5件の晩御飯おすすめを通知しました");
		});

		it("未食のメニューは「未食」と表示される", async () => {
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([
					{
						menu_id: 1,
						menu_name: "未食メニュー",
						last_ate_date: null,
					},
				]),
			};

			await executeDinnerRecommendationJob(mockRecommendationRepo);

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("未食");
		});

		it("最後に食べてから日数が経過しているメニューは日数付きで表示される", async () => {
			const sixtyOneDaysAgo = new Date();
			sixtyOneDaysAgo.setDate(sixtyOneDaysAgo.getDate() - 61);
			const sixtyOneDaysAgoStr = sixtyOneDaysAgo.toISOString().split("T")[0];

			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([
					{
						menu_id: 1,
						menu_name: "古いメニュー",
						last_ate_date: sixtyOneDaysAgoStr,
					},
				]),
			};

			await executeDinnerRecommendationJob(mockRecommendationRepo);

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("日前に食べました");
		});
	});

	describe("executeGmailNotificationJob", () => {
		it("未読メールがない場合 → Slackを呼ばずに executed:false を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockResolvedValue([]);

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("invalid_grant"),
			);

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue({
					key: "notify.gmail_oauth_error_notified",
					value: "true",
					created_at: new Date(),
					updated_at: new Date(),
				}),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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
			vi.mocked(fetchUnreadMessages).mockResolvedValue([]);

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue({
					key: "notify.gmail_oauth_error_notified",
					value: "true",
					created_at: new Date(),
					updated_at: new Date(),
				}),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "未読メールはありません",
			});
			// フラグがリセットされていることを確認
			expect(vi.mocked(mockSettingsRepo.upsert)).toHaveBeenCalledWith({
				key: "notify.gmail_oauth_error_notified",
				value: "false",
			});
		});

		it("invalid_grant 以外のエラーの場合 → エラーをそのままスローする", async () => {
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("network error"),
			);

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn(),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			await expect(
				executeGmailNotificationJob(
					mockSettingsRepo,
					mockNotifiedMailRepo,
					mockBlacklistRepo,
					mockSubjectFilterRepo,
				),
			).rejects.toThrow("network error");
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("未読メールはあるが新着メールではない場合 → Slackを呼ばずに executed:false を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "test-message-id", snippet: "Test email" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "test-message-id",
				subject: "New email",
				from: "sender@example.com",
			});

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn().mockResolvedValue([
					{
						id: 1,
						message_id: "test-message-id",
						from: "sender@example.com",
						subject: "New email",
						notified_at: new Date(),
						created_at: new Date(),
						updated_at: new Date(),
					},
				]),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "blocked-mail-id", snippet: "Blocked email" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "blocked-mail-id",
				subject: "Blocked subject",
				from: "blocked@example.com",
			});

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue(["blocked@example.com"]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue(["blocked@example.com"]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "filtered-mail-id", snippet: "SSH notification" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "filtered-mail-id",
				subject: "New SSH key added to your account",
				from: "noreply@github.com",
			});

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue(["SSH key"]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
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
			vi.mocked(fetchUnreadMessages).mockResolvedValue([
				{ id: "filtered-mail-id", snippet: "GitHub notification" },
			]);
			vi.mocked(fetchMessageDetail).mockResolvedValue({
				id: "filtered-mail-id",
				subject: "[GitHub] New pull request",
				from: "noreply@github.com",
			});

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi.fn().mockResolvedValue(null),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn().mockResolvedValue([]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn().mockResolvedValue(["github"]),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
			);

			expect(fetchMock).not.toHaveBeenCalled();
			expect(result.executed).toBe(false);
		});

		it("invalid_grant時にDB接続エラーが発生 → Slack通知を送らずに executed:false を返す", async () => {
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("invalid_grant"),
			);

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi
					.fn()
					.mockRejectedValue(
						new Error("connection failure during authentication"),
					),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "リフレッシュトークンが失効しています",
			});
			// DB接続エラー時はSlack通知を送らない（重複通知を防ぐため）
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("認証回復後のDB接続エラー → Slack通知が送られず processed:false で続行", async () => {
			vi.mocked(fetchUnreadMessages).mockResolvedValue([]);

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi
					.fn()
					.mockRejectedValue(
						new Error("connection failure during authentication"),
					),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "未読メールはありません",
			});
			// DB接続エラー時もSlack通知は送られない
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("invalid_grant時にDB接続エラーが発生し、フラグが未設定 → ログ出力のみで処理が続行", async () => {
			vi.mocked(fetchUnreadMessages).mockRejectedValue(
				new Error("invalid_grant"),
			);

			const mockSettingsRepo: SettingsRepository = {
				findAll: vi.fn(),
				findByKey: vi
					.fn()
					.mockRejectedValue(
						new Error("connection failure during authentication"),
					),
				upsert: vi.fn(),
			};
			const mockNotifiedMailRepo: NotifiedMailRepository = {
				findAll: vi.fn(),
				create: vi.fn(),
			};
			const mockBlacklistRepo: MailBlacklistRepository = {
				findAll: vi.fn(),
				findAllEmails: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};
			const mockSubjectFilterRepo: SubjectFilterRepository = {
				findAll: vi.fn(),
				findAllKeywords: vi.fn(),
				create: vi.fn(),
				update: vi.fn(),
				delete: vi.fn(),
			};

			const result = await executeGmailNotificationJob(
				mockSettingsRepo,
				mockNotifiedMailRepo,
				mockBlacklistRepo,
				mockSubjectFilterRepo,
			);

			expect(result).toEqual({
				job: "gmailNotification",
				executed: false,
				message: "リフレッシュトークンが失効しています",
			});
			// DB接続エラー時はSlack通知を送らない（フラグ状態が不確実なため）
			expect(fetchMock).not.toHaveBeenCalled();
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
