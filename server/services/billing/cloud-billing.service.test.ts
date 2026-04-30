import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	type BillingReport,
	formatBillingSlackMessage,
	generateBillingReport,
} from "./cloud-billing.service.js";

vi.mock("../../lib/cloud-billing.js", () => ({
	fetchAllBillingData: vi.fn(),
}));

describe("cloud-billing.service", () => {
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

	describe("formatBillingSlackMessage", () => {
		it("請求レポートをSlackメッセージにフォーマットできる", () => {
			const report: BillingReport = {
				date: new Date("2026-04-30"),
				text: "2026-04-30 時点の利用料金\n- Fly.io $0\n- Cloudflare $0\n- Supabase: $0",
				totalCost: 0,
			};

			const message = formatBillingSlackMessage(report);

			expect(message).toContain("💰 クラウド請求情報");
			expect(message).toContain("2026-04-30 時点の利用料金");
			expect(message).toContain("合計: $0.00");
		});

		it("複数の料金が含まれる場合、合計を正しく表示する", () => {
			const report: BillingReport = {
				date: new Date("2026-04-30"),
				text: "2026-04-30 時点の利用料金\n- Fly.io $1.50\n- Cloudflare $2.75\n- Supabase: $0.50",
				totalCost: 4.75,
			};

			const message = formatBillingSlackMessage(report);

			expect(message).toContain("合計: $4.75");
		});
	});

	describe("generateBillingReport", () => {
		it("すべてのクラウドサービスの情報が取得できる場合、レポートを生成できる", async () => {
			const { fetchAllBillingData } = await import(
				"../../lib/cloud-billing.js"
			);
			vi.mocked(fetchAllBillingData).mockResolvedValue({
				date: new Date("2026-04-30"),
				flyIo: {
					machines: [{ name: "app", cost: 0 }],
					totalCost: 0,
				},
				cloudflare: {
					buckets: [
						{
							name: "backup",
							storageGB: 10,
							readRequests: 100,
							writeRequests: 50,
						},
					],
					totalStorageGB: 10,
					totalReadRequests: 100,
					totalWriteRequests: 50,
					totalCost: 0,
				},
				supabase: {
					database: { usageBytes: 1024 * 1024 * 1024 },
					storage: { usageBytes: 2048 * 1024 * 1024 },
					totalCost: 0,
				},
				totalCost: 0,
			});

			const report = await generateBillingReport();

			expect(report.totalCost).toBe(0);
			expect(report.text).toContain("2026-04-30 時点の利用料金");
			expect(report.text).toContain("Fly.io");
			expect(report.text).toContain("Cloudflare");
			expect(report.text).toContain("Supabase");
		});

		it("一部のサービスのみ利用可能な場合、取得できたものだけを表示する", async () => {
			const { fetchAllBillingData } = await import(
				"../../lib/cloud-billing.js"
			);
			vi.mocked(fetchAllBillingData).mockResolvedValue({
				date: new Date("2026-04-30"),
				flyIo: {
					machines: [{ name: "app", cost: 1.5 }],
					totalCost: 1.5,
				},
				cloudflare: null,
				supabase: null,
				totalCost: 1.5,
			});

			const report = await generateBillingReport();

			expect(report.totalCost).toBe(1.5);
			expect(report.text).toContain("Fly.io");
			expect(report.text).not.toContain("Cloudflare");
			expect(report.text).not.toContain("Supabase");
		});

		it("エラーが発生した場合、例外をスローする", async () => {
			const { fetchAllBillingData } = await import(
				"../../lib/cloud-billing.js"
			);
			vi.mocked(fetchAllBillingData).mockRejectedValue(new Error("API エラー"));

			await expect(generateBillingReport()).rejects.toThrow("API エラー");
		});
	});
});
