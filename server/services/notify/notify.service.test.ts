import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchKantoPollenForecast } from "../../lib/pollen.js";
import { executeMoneyJob, executePollenForecastJob } from "./notify.service.js";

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
		delete process.env.MONEY_APP_URL;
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
			expect(body.text).toContain("/records");
		});

		it("MONEY_APP_URL が設定されている場合 → 通知リンクにそのURLを使用する", async () => {
			process.env.MONEY_APP_URL = "https://money.example.com";
			vi.useFakeTimers();
			vi.setSystemTime(new Date("2026-03-09T09:00:00"));

			await executeMoneyJob();

			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("https://money.example.com/records");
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
