import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchKantoPollenForecast } from "../../lib/pollen.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import type { RecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import {
	executeDinnerRecommendationJob,
	executeMoneyJob,
	executePollenForecastJob,
} from "./notify.service.js";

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

// Mock作成ヘルパー関数
const createDefaultMocks = () => {
	const mockSettingsRepo: SettingsRepository = {
		findAll: vi.fn(),
		findByKey: vi.fn().mockResolvedValue(null),
		upsert: vi.fn(),
	};

	return { mockSettingsRepo };
};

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
		delete process.env.APP_BASE_URL;
	});

	describe("executeMoneyJob", () => {
		it("第二月曜日の場合 → Slack通知を送信して executed:true を返す", async () => {
			// 2026年3月9日 = 月曜日かつ第二週（9日）
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-09T09:00:00"));

			const { mockSettingsRepo } = createDefaultMocks();
			const result = await executeMoneyJob(mockSettingsRepo);

			expect(result).toEqual({
				job: "money",
				executed: true,
				message: "先月分の収支入力を通知しました",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("第二月曜日");
		});

		it("APP_BASE_URL が設定されている場合 → 通知リンクにそのURLを使用する", async () => {
			process.env.APP_BASE_URL = "https://example.com/";
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-09T09:00:00"));

			const { mockSettingsRepo } = createDefaultMocks();
			await executeMoneyJob(mockSettingsRepo);

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("https://example.com/money/edit");
		});

		it("第二月曜日でない場合（通常の月曜日）→ Slackを呼ばずに executed:false を返す", async () => {
			// 2026年3月2日 = 月曜日だが第一週（2日）
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-02T09:00:00"));

			const { mockSettingsRepo } = createDefaultMocks();
			const result = await executeMoneyJob(mockSettingsRepo);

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

			const { mockSettingsRepo } = createDefaultMocks();
			const result = await executeMoneyJob(mockSettingsRepo);

			expect(result).toEqual({
				job: "money",
				executed: false,
				message: "今日は毎月第二月曜日ではありません",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("通知が無効の場合 → Slackを呼ばずに executed:false を返す", async () => {
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-09T09:00:00"));

			const { mockSettingsRepo } = createDefaultMocks();
			vi.mocked(mockSettingsRepo.findByKey).mockResolvedValue({
				key: "notify.money.enabled",
				value: "false",
				created_at: new Date(),
				updated_at: new Date(),
			});

			const result = await executeMoneyJob(mockSettingsRepo);

			expect(result).toEqual({
				job: "money",
				executed: false,
				message: "通知が無効になっています",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});
	});

	describe("executeDinnerRecommendationJob", () => {
		it("候補メニューがない場合 → Slackを呼ばずに executed:false を返す", async () => {
			const { mockSettingsRepo } = createDefaultMocks();
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([]),
			};

			const result = await executeDinnerRecommendationJob(
				mockSettingsRepo,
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

			const { mockSettingsRepo } = createDefaultMocks();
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
				mockSettingsRepo,
				mockRecommendationRepo,
			);

			expect(result.executed).toBe(false);
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("1ヶ月以上食べていないメニューがある場合 → Slack通知を1回送信して executed:true を返す", async () => {
			const { mockSettingsRepo } = createDefaultMocks();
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
				mockSettingsRepo,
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
			const { mockSettingsRepo } = createDefaultMocks();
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
				mockSettingsRepo,
				mockRecommendationRepo,
			);

			expect(result.executed).toBe(true);
			expect(result.message).toBe("5件の晩御飯おすすめを通知しました");
		});

		it("未食のメニューは「未食」と表示される", async () => {
			const { mockSettingsRepo } = createDefaultMocks();
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([
					{
						menu_id: 1,
						menu_name: "未食メニュー",
						last_ate_date: null,
					},
				]),
			};

			await executeDinnerRecommendationJob(
				mockSettingsRepo,
				mockRecommendationRepo,
			);

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("未食");
		});

		it("最後に食べてから日数が経過しているメニューは日数付きで表示される", async () => {
			const sixtyOneDaysAgo = new Date();
			sixtyOneDaysAgo.setDate(sixtyOneDaysAgo.getDate() - 61);
			const sixtyOneDaysAgoStr = sixtyOneDaysAgo.toISOString().split("T")[0];

			const { mockSettingsRepo } = createDefaultMocks();
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn().mockResolvedValue([
					{
						menu_id: 1,
						menu_name: "古いメニュー",
						last_ate_date: sixtyOneDaysAgoStr,
					},
				]),
			};

			await executeDinnerRecommendationJob(
				mockSettingsRepo,
				mockRecommendationRepo,
			);

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("日前に食べました");
		});

		it("通知が無効の場合 → Slackを呼ばずに executed:false を返す", async () => {
			const { mockSettingsRepo } = createDefaultMocks();
			vi.mocked(mockSettingsRepo.findByKey).mockResolvedValue({
				key: "notify.dinnerRecommendation.enabled",
				value: "false",
				created_at: new Date(),
				updated_at: new Date(),
			});
			const mockRecommendationRepo: RecommendationRepository = {
				findMenuLastAteDates: vi.fn(),
			};

			const result = await executeDinnerRecommendationJob(
				mockSettingsRepo,
				mockRecommendationRepo,
			);

			expect(result).toEqual({
				job: "dinnerRecommendation",
				executed: false,
				message: "通知が無効になっています",
			});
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

			const { mockSettingsRepo } = createDefaultMocks();
			const result = await executePollenForecastJob(mockSettingsRepo);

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

			const { mockSettingsRepo } = createDefaultMocks();
			const result = await executePollenForecastJob(mockSettingsRepo);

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

			const { mockSettingsRepo } = createDefaultMocks();
			const result = await executePollenForecastJob(mockSettingsRepo);

			expect(result).toEqual({
				job: "pollenForecast",
				executed: false,
				message: "花粉予報の取得に失敗しました: ネットワークエラー",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("通知が無効の場合 → Slackを呼ばずに executed:false を返す", async () => {
			const { mockSettingsRepo } = createDefaultMocks();
			vi.mocked(mockSettingsRepo.findByKey).mockResolvedValue({
				key: "notify.pollenForecast.enabled",
				value: "false",
				created_at: new Date(),
				updated_at: new Date(),
			});

			const result = await executePollenForecastJob(mockSettingsRepo);

			expect(result).toEqual({
				job: "pollenForecast",
				executed: false,
				message: "通知が無効になっています",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});
	});
});
