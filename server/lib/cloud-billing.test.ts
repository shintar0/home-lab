import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	fetchAllBillingData,
	fetchCloudflareR2Data,
	fetchFlyMeterData,
	fetchSupabaseData,
} from "./cloud-billing.js";

vi.mock("./logger.js", () => ({
	default: {
		warn: vi.fn(),
		info: vi.fn(),
		error: vi.fn(),
	},
}));

describe("cloud-billing.lib", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		delete process.env.FLY_API_TOKEN;
		delete process.env.CLOUDFLARE_ACCOUNT_ID;
		delete process.env.CLOUDFLARE_API_TOKEN;
		delete process.env.SUPABASE_PROJECT_REF;
		delete process.env.SUPABASE_API_KEY;
	});

	describe("fetchFlyMeterData", () => {
		it("FLY_API_TOKEN が設定されていない場合、null を返す", async () => {
			const result = await fetchFlyMeterData();
			expect(result).toBeNull();
		});

		it("Fly.io GraphQL API から メーター情報を取得できる", async () => {
			process.env.FLY_API_TOKEN = "test-token";
			fetchMock.mockResolvedValue({
				ok: true,
				json: async () => ({
					data: {
						viewer: {
							apps: {
								edges: [
									{
										node: {
											name: "app-1",
											currentBillingCycle: { cost: 10.5 },
										},
									},
									{
										node: {
											name: "app-2",
											currentBillingCycle: { cost: 5.25 },
										},
									},
								],
							},
						},
					},
				}),
			});

			const result = await fetchFlyMeterData();

			expect(result).toEqual({
				machines: [
					{ name: "app-1", cost: 10.5 },
					{ name: "app-2", cost: 5.25 },
				],
				totalCost: 15.75,
			});
		});

		it("API が 400 エラーを返す場合、null を返す", async () => {
			process.env.FLY_API_TOKEN = "test-token";
			fetchMock.mockResolvedValue({
				ok: false,
				status: 400,
			});

			const result = await fetchFlyMeterData();

			expect(result).toBeNull();
		});

		it("APIレスポンスが無効な場合、null を返す", async () => {
			process.env.FLY_API_TOKEN = "test-token";
			fetchMock.mockResolvedValue({
				ok: true,
				json: async () => ({}),
			});

			const result = await fetchFlyMeterData();

			expect(result).toBeNull();
		});

		it("ネットワークエラーが発生した場合、null を返す", async () => {
			process.env.FLY_API_TOKEN = "test-token";
			fetchMock.mockRejectedValue(new Error("Network error"));

			const result = await fetchFlyMeterData();

			expect(result).toBeNull();
		});
	});

	describe("fetchCloudflareR2Data", () => {
		it("環境変数が設定されていない場合、null を返す", async () => {
			const result = await fetchCloudflareR2Data();
			expect(result).toBeNull();
		});

		it("Cloudflare API からバケット情報を取得できる", async () => {
			process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-id";
			process.env.CLOUDFLARE_API_TOKEN = "test-token";
			fetchMock.mockResolvedValue({
				ok: true,
				json: async () => ({
					result: [{ name: "bucket-1" }, { name: "bucket-2" }],
				}),
			});

			const result = await fetchCloudflareR2Data();

			expect(result).toEqual({
				buckets: [
					{
						name: "bucket-1",
						storageGB: 0,
						readRequests: 0,
						writeRequests: 0,
					},
					{
						name: "bucket-2",
						storageGB: 0,
						readRequests: 0,
						writeRequests: 0,
					},
				],
				totalStorageGB: 0,
				totalReadRequests: 0,
				totalWriteRequests: 0,
				totalCost: 0,
			});
		});

		it("API が エラーを返す場合、null を返す", async () => {
			process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-id";
			process.env.CLOUDFLARE_API_TOKEN = "test-token";
			fetchMock.mockResolvedValue({
				ok: false,
				status: 401,
			});

			const result = await fetchCloudflareR2Data();

			expect(result).toBeNull();
		});

		it("APIレスポンスが無効な場合、null を返す", async () => {
			process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-id";
			process.env.CLOUDFLARE_API_TOKEN = "test-token";
			fetchMock.mockResolvedValue({
				ok: true,
				json: async () => ({ result: null }),
			});

			const result = await fetchCloudflareR2Data();

			expect(result).toBeNull();
		});
	});

	describe("fetchSupabaseData", () => {
		it("環境変数が設定されていない場合、null を返す", async () => {
			const result = await fetchSupabaseData();
			expect(result).toBeNull();
		});

		it("Supabase Management API から使用状況を取得できる", async () => {
			process.env.SUPABASE_PROJECT_REF = "test-project";
			process.env.SUPABASE_API_KEY = "test-key";
			fetchMock.mockResolvedValue({
				ok: true,
				json: async () => ({
					usage: [
						{ metric: "db_size", usage: 1024 * 1024 * 100 },
						{ metric: "storage_size", usage: 1024 * 1024 * 500 },
					],
				}),
			});

			const result = await fetchSupabaseData();

			expect(result).toEqual({
				database: { usageBytes: 1024 * 1024 * 100 },
				storage: { usageBytes: 1024 * 1024 * 500 },
				totalCost: 0,
			});
		});

		it("API がエラーを返す場合、null を返す", async () => {
			process.env.SUPABASE_PROJECT_REF = "test-project";
			process.env.SUPABASE_API_KEY = "test-key";
			fetchMock.mockResolvedValue({
				ok: false,
				status: 403,
			});

			const result = await fetchSupabaseData();

			expect(result).toBeNull();
		});

		it("APIレスポンスが無効な場合、デフォルト値を返す", async () => {
			process.env.SUPABASE_PROJECT_REF = "test-project";
			process.env.SUPABASE_API_KEY = "test-key";
			fetchMock.mockResolvedValue({
				ok: true,
				json: async () => ({}),
			});

			const result = await fetchSupabaseData();

			expect(result).toEqual({
				database: { usageBytes: 0 },
				storage: { usageBytes: 0 },
				totalCost: 0,
			});
		});

		it("usage 配列が存在しない場合、デフォルト値を返す", async () => {
			process.env.SUPABASE_PROJECT_REF = "test-project";
			process.env.SUPABASE_API_KEY = "test-key";
			fetchMock.mockResolvedValue({
				ok: true,
				json: async () => ({
					usage: [{ metric: "other_metric", usage: 1000 }],
				}),
			});

			const result = await fetchSupabaseData();

			expect(result).toEqual({
				database: { usageBytes: 0 },
				storage: { usageBytes: 0 },
				totalCost: 0,
			});
		});
	});

	describe("fetchAllBillingData", () => {
		it("すべてのクラウドサービスからデータを取得できる", async () => {
			process.env.FLY_API_TOKEN = "fly-token";
			process.env.CLOUDFLARE_ACCOUNT_ID = "cf-account";
			process.env.CLOUDFLARE_API_TOKEN = "cf-token";
			process.env.SUPABASE_PROJECT_REF = "sb-project";
			process.env.SUPABASE_API_KEY = "sb-key";

			let callCount = 0;
			fetchMock.mockImplementation(async () => {
				callCount++;
				if (callCount === 1) {
					// Fly.io
					return {
						ok: true,
						json: async () => ({
							data: {
								viewer: {
									apps: {
										edges: [
											{
												node: {
													name: "app",
													currentBillingCycle: { cost: 10 },
												},
											},
										],
									},
								},
							},
						}),
					};
				}
				if (callCount === 2) {
					// Cloudflare
					return {
						ok: true,
						json: async () => ({
							result: [{ name: "bucket" }],
						}),
					};
				}
				// Supabase
				return {
					ok: true,
					json: async () => ({
						usage: [{ metric: "db_size", usage: 1000 }],
					}),
				};
			});

			const result = await fetchAllBillingData();

			expect(result.flyIo).toEqual({
				machines: [{ name: "app", cost: 10 }],
				totalCost: 10,
			});
			expect(result.cloudflare).not.toBeNull();
			expect(result.supabase).not.toBeNull();
			expect(result.totalCost).toBe(10);
		});
	});
});
