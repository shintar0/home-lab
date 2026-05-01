import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import type { InvestmentTrustRepository } from "../../repositories/investment/investmentTrust.repository.js";
import { executeInvestmentTrustJob } from "./investmentTrust.notify.service.js";

vi.mock("../../lib/minkabu.js", () => ({
	fetchFundPrice: vi.fn(),
}));

const makeSettingsRepo = (value: string | null = null): SettingsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findByKey: vi
		.fn()
		.mockResolvedValue(
			value !== null ? { key: "notify.investmentTrust.enabled", value } : null,
		),
	upsert: vi.fn(),
});

const makeInvestmentTrustRepo = (
	funds: {
		id: string;
		code: string;
		name: string;
		created_at: Date;
		updated_at: Date;
	}[] = [],
): InvestmentTrustRepository => ({
	findAll: vi.fn().mockResolvedValue(funds),
});

const FUND_ORCAN = {
	id: "uuid-1",
	code: "0331418A",
	name: "オルカン",
	created_at: new Date(),
	updated_at: new Date(),
};
const FUND_SP500 = {
	id: "uuid-2",
	code: "03311187",
	name: "S&P500",
	created_at: new Date(),
	updated_at: new Date(),
};

describe("investmentTrust.notify.service", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.com/test";
		fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		delete process.env.SLACK_WEBHOOK_URL;
		vi.clearAllMocks();
	});

	describe("executeInvestmentTrustJob", () => {
		it("通知が無効の場合、executed:false を返す", async () => {
			const result = await executeInvestmentTrustJob(
				makeSettingsRepo("false"),
				makeInvestmentTrustRepo(),
			);

			expect(result).toEqual({
				job: "investmentTrust",
				executed: false,
				message: "通知が無効になっています",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("監視対象ファンドがない場合、executed:false を返す", async () => {
			const result = await executeInvestmentTrustJob(
				makeSettingsRepo(),
				makeInvestmentTrustRepo([]),
			);

			expect(result).toEqual({
				job: "investmentTrust",
				executed: false,
				message: "監視対象の投資信託がありません",
			});
		});

		it("前日比が閾値以上の場合、通知しない", async () => {
			const { fetchFundPrice } = await import("../../lib/minkabu.js");
			vi.mocked(fetchFundPrice).mockResolvedValue({
				code: "0331418A",
				price: 35000,
				changePercent: -1.5,
			});

			const result = await executeInvestmentTrustJob(
				makeSettingsRepo(),
				makeInvestmentTrustRepo([FUND_ORCAN]),
			);

			expect(result.executed).toBe(false);
			expect(result.message).toContain("下落基準");
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("前日比が-5%以下のファンドがある場合、Slack通知して executed:true を返す", async () => {
			const { fetchFundPrice } = await import("../../lib/minkabu.js");
			vi.mocked(fetchFundPrice).mockResolvedValue({
				code: "0331418A",
				price: 33000,
				changePercent: -5.22,
			});

			const result = await executeInvestmentTrustJob(
				makeSettingsRepo(),
				makeInvestmentTrustRepo([FUND_ORCAN]),
			);

			expect(result).toEqual({
				job: "investmentTrust",
				executed: true,
				message: "1件の投資信託下落を通知しました",
			});
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("買い増しチャンス");
			expect(body.text).toContain("オルカン");
			expect(body.text).toContain("-5.22%");
		});

		it("複数ファンドのうち閾値を超えたもののみ通知する", async () => {
			const { fetchFundPrice } = await import("../../lib/minkabu.js");
			vi.mocked(fetchFundPrice)
				.mockResolvedValueOnce({
					code: "0331418A",
					price: 33000,
					changePercent: -5.22,
				})
				.mockResolvedValueOnce({
					code: "03311187",
					price: 28000,
					changePercent: -1.5,
				});

			const result = await executeInvestmentTrustJob(
				makeSettingsRepo(),
				makeInvestmentTrustRepo([FUND_ORCAN, FUND_SP500]),
			);

			expect(result.executed).toBe(true);
			expect(result.message).toContain("1件");
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("オルカン");
			expect(body.text).not.toContain("S&P500");
		});

		it("一部のファンドの価格取得が失敗しても他のファンドを処理する", async () => {
			const { fetchFundPrice } = await import("../../lib/minkabu.js");
			vi.mocked(fetchFundPrice)
				.mockRejectedValueOnce(new Error("スクレイピング失敗"))
				.mockResolvedValueOnce({
					code: "03311187",
					price: 26000,
					changePercent: -6.1,
				});

			const result = await executeInvestmentTrustJob(
				makeSettingsRepo(),
				makeInvestmentTrustRepo([FUND_ORCAN, FUND_SP500]),
			);

			expect(result.executed).toBe(true);
			expect(result.message).toContain("1件");
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("S&P500");
		});
	});
});
