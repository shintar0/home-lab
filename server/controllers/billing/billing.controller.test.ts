import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { executeBillingCheckJob } from "./billing.controller.js";

vi.mock("../../services/billing/cloud-billing.service.js", () => ({
	generateBillingReport: vi.fn(),
	formatBillingSlackMessage: vi.fn(),
}));

describe("billing.controller", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.com/test";
		fetchMock = vi.fn().mockResolvedValue({ ok: true });
		vi.stubGlobal("fetch", fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		delete process.env.SLACK_WEBHOOK_URL;
	});

	describe("executeBillingCheckJob", () => {
		it("請求情報チェックジョブが成功して executed:true を返す", async () => {
			const { generateBillingReport, formatBillingSlackMessage } = await import(
				"../../services/billing/cloud-billing.service.js"
			);

			vi.mocked(generateBillingReport).mockResolvedValue({
				date: new Date("2026-04-30"),
				text: "2026-04-30 時点の利用料金\n- Fly.io $0",
				totalCost: 0,
			});

			vi.mocked(formatBillingSlackMessage).mockReturnValue(
				"💰 クラウド請求情報\n2026-04-30 時点の利用料金\n- Fly.io $0\n\n合計: $0.00",
			);

			const result = await executeBillingCheckJob();

			expect(result).toEqual({
				job: "billingCheck",
				executed: true,
				message: expect.stringContaining("請求情報チェック完了"),
			});
			expect(fetchMock).toHaveBeenCalledOnce();
		});

		it("請求情報チェックジョブが失敗して executed:false を返す", async () => {
			const { generateBillingReport } = await import(
				"../../services/billing/cloud-billing.service.js"
			);

			vi.mocked(generateBillingReport).mockRejectedValue(
				new Error("API エラー"),
			);

			const result = await executeBillingCheckJob();

			expect(result).toEqual({
				job: "billingCheck",
				executed: false,
				message: expect.stringContaining("請求情報チェック失敗"),
			});
			// 失敗通知用に Slack に 1 回呼ばれる
			expect(fetchMock).toHaveBeenCalledOnce();
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("❌");
		});

		it("SLACK_WEBHOOK_URL が設定されていない場合、エラーを返す", async () => {
			delete process.env.SLACK_WEBHOOK_URL;

			const { generateBillingReport } = await import(
				"../../services/billing/cloud-billing.service.js"
			);

			vi.mocked(generateBillingReport).mockResolvedValue({
				date: new Date("2026-04-30"),
				text: "2026-04-30 時点の利用料金\n- Fly.io $0",
				totalCost: 0,
			});

			const result = await executeBillingCheckJob();

			expect(result.executed).toBe(false);
			expect(result.message).toContain("請求情報チェック失敗");
		});
	});
});
