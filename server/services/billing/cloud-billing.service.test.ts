import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import {
	type BillingReport,
	executeBillingCheckJob,
	formatBillingSlackMessage,
	generateBillingReport,
} from "./cloud-billing.service.js";

vi.mock("../../lib/cloud-billing.js", () => ({
	fetchAllBillingData: vi.fn(),
}));

/** 通知が有効な状態のモック settingsRepo */
const makeSettingsRepo = (value: string | null = null): SettingsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findByKey: vi
		.fn()
		.mockResolvedValue(
			value !== null ? { key: "notify.cloudBilling.enabled", value } : null,
		),
	upsert: vi.fn(),
});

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

	describe("executeBillingCheckJob", () => {
		it("通知が無効の場合、executed:false を返す", async () => {
			const result = await executeBillingCheckJob(makeSettingsRepo("false"));

			expect(result).toEqual({
				job: "billingCheck",
				executed: false,
				message: "通知が無効になっています",
			});
			expect(fetchMock).not.toHaveBeenCalled();
		});

		it("請求情報チェックジョブが成功して executed:true を返す", async () => {
			const { fetchAllBillingData } = await import(
				"../../lib/cloud-billing.js"
			);
			vi.mocked(fetchAllBillingData).mockResolvedValue({
				date: new Date("2026-04-30"),
				flyIo: { machines: [{ name: "app", cost: 0 }], totalCost: 0 },
				cloudflare: null,
				supabase: null,
				totalCost: 0,
			});

			const result = await executeBillingCheckJob(makeSettingsRepo());

			expect(result).toEqual({
				job: "billingCheck",
				executed: true,
				message: expect.stringContaining("請求情報チェック完了"),
			});
			expect(fetchMock).toHaveBeenCalledOnce();
		});

		it("請求情報チェックジョブが失敗して executed:false を返す", async () => {
			const { fetchAllBillingData } = await import(
				"../../lib/cloud-billing.js"
			);
			vi.mocked(fetchAllBillingData).mockRejectedValue(new Error("API エラー"));

			const result = await executeBillingCheckJob(makeSettingsRepo());

			expect(result).toEqual({
				job: "billingCheck",
				executed: false,
				message: expect.stringContaining("請求情報チェック失敗"),
			});
			const body = JSON.parse(fetchMock.mock.calls[0][1].body);
			expect(body.text).toContain("❌");
		});

		it("SLACK_WEBHOOK_URL が設定されていない場合、executed:false を返す", async () => {
			delete process.env.SLACK_WEBHOOK_URL;

			const { fetchAllBillingData } = await import(
				"../../lib/cloud-billing.js"
			);
			vi.mocked(fetchAllBillingData).mockResolvedValue({
				date: new Date("2026-04-30"),
				flyIo: { machines: [], totalCost: 0 },
				cloudflare: null,
				supabase: null,
				totalCost: 0,
			});

			const result = await executeBillingCheckJob(makeSettingsRepo());

			expect(result.executed).toBe(false);
			expect(result.message).toContain("請求情報チェック失敗");
		});
	});
});
