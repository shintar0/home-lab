/**
 * クラウドサービスの請求情報を取得するライブラリ
 */

import logger from "../logger.js";

/** Fly.io のメーター情報 */
export interface FlyMeterData {
	machines: {
		name: string;
		cost: number; // ドル
	}[];
	totalCost: number;
}

/** Cloudflare R2 の使用状況 */
export interface CloudflareR2Data {
	buckets: {
		name: string;
		storageGB: number; // GB
		readRequests: number; // リクエスト数
		writeRequests: number; // リクエスト数
	}[];
	totalStorageGB: number;
	totalReadRequests: number;
	totalWriteRequests: number;
	totalCost: number;
}

/** Supabase の使用状況 */
export interface SupabaseData {
	database: {
		usageBytes: number; // バイト
	};
	storage: {
		usageBytes: number; // バイト
	};
	totalCost: number;
}

/** 統合された請求情報 */
export interface BillingData {
	date: Date;
	flyIo: FlyMeterData | null;
	cloudflare: CloudflareR2Data | null;
	supabase: SupabaseData | null;
	totalCost: number;
}

/**
 * Fly.io のメーター情報を取得する
 * @returns Fly.io の使用データ
 */
export async function fetchFlyMeterData(): Promise<FlyMeterData | null> {
	const apiToken = process.env.FLY_API_TOKEN;
	if (!apiToken) {
		logger.warn("FLY_API_TOKEN が設定されていません");
		return null;
	}

	try {
		// Fly.io GraphQL API を使用してメーター情報を取得
		const query = `
      query {
        viewer {
          apps(first: 100) {
            edges {
              node {
                name
                currentBillingCycle {
                  cost
                }
              }
            }
          }
        }
      }
    `;

		const response = await fetch("https://api.fly.io/graphql", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${apiToken}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ query }),
		});

		if (!response.ok) {
			logger.error("Fly.io API エラー", { status: response.status });
			return null;
		}

		const data = (await response.json()) as Record<string, unknown>;

		// APIレスポンスのバリデーション
		if (!data.data) {
			logger.warn("Fly.io API レスポンスが無効です");
			return null;
		}

		const appData = (
			(data.data as Record<string, unknown>)?.viewer as Record<string, unknown>
		)?.apps as Record<
			string,
			Array<{ node: { name: string; currentBillingCycle: { cost: number } } }>
		>;
		const apps = appData?.edges || [];

		const machines = apps.map(
			(edge: {
				node: { name: string; currentBillingCycle: { cost: number } };
			}) => ({
				name: edge.node.name,
				cost: edge.node.currentBillingCycle?.cost || 0,
			}),
		);

		const totalCost = machines.reduce(
			(sum: number, m: { cost: number }) => sum + m.cost,
			0,
		);

		logger.info("Fly.io メーター情報を取得しました", {
			machines: machines.length,
			totalCost,
		});
		return { machines, totalCost };
	} catch (error) {
		logger.error("Fly.io メーター取得エラー:", error);
		return null;
	}
}

/**
 * Cloudflare R2 の使用状況を取得する
 * @returns Cloudflare R2 の使用データ
 */
export async function fetchCloudflareR2Data(): Promise<CloudflareR2Data | null> {
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
	const apiToken = process.env.CLOUDFLARE_API_TOKEN;

	if (!accountId || !apiToken) {
		logger.warn(
			"CLOUDFLARE_ACCOUNT_ID または CLOUDFLARE_API_TOKEN が設定されていません",
		);
		return null;
	}

	try {
		// Cloudflare API v4 を使用して R2 バケット情報を取得
		const response = await fetch(
			`https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets`,
			{
				headers: {
					Authorization: `Bearer ${apiToken}`,
					"Content-Type": "application/json",
				},
			},
		);

		if (!response.ok) {
			logger.error("Cloudflare API エラー", { status: response.status });
			return null;
		}

		const data = (await response.json()) as Record<string, unknown>;

		// APIレスポンスのバリデーション
		if (!Array.isArray(data.result)) {
			logger.warn("Cloudflare API レスポンスが無効です");
			return null;
		}

		const bucketList = (data.result as Array<{ name: string }>) || [];

		// 各バケットの詳細情報を取得（今後、Analytics API で実装予定）
		const buckets = bucketList.map((bucket: { name: string }) => ({
			name: bucket.name,
			storageGB: 0, // 実装時に Analytics API で取得
			readRequests: 0, // 実装時に Analytics API で取得
			writeRequests: 0, // 実装時に Analytics API で取得
		}));

		const totalStorageGB = buckets.reduce(
			(sum: number, b: { storageGB: number }) => sum + b.storageGB,
			0,
		);
		const totalReadRequests = buckets.reduce(
			(sum: number, b: { readRequests: number }) => sum + b.readRequests,
			0,
		);
		const totalWriteRequests = buckets.reduce(
			(sum: number, b: { writeRequests: number }) => sum + b.writeRequests,
			0,
		);

		logger.info("Cloudflare R2 バケット情報を取得しました", {
			buckets: buckets.length,
		});

		return {
			buckets,
			totalStorageGB,
			totalReadRequests,
			totalWriteRequests,
			totalCost: 0, // 実装時に計算
		};
	} catch (error) {
		logger.error("Cloudflare R2 情報取得エラー:", error);
		return null;
	}
}

/**
 * Supabase の使用状況を取得する
 * @returns Supabase の使用データ
 */
export async function fetchSupabaseData(): Promise<SupabaseData | null> {
	const projectRef = process.env.SUPABASE_PROJECT_REF;
	const supabaseApiKey = process.env.SUPABASE_API_KEY;

	if (!projectRef || !supabaseApiKey) {
		logger.warn(
			"SUPABASE_PROJECT_REF または SUPABASE_API_KEY が設定されていません",
		);
		return null;
	}

	try {
		// Supabase Management API を使用して使用状況を取得
		const response = await fetch(
			`https://api.supabase.com/v1/projects/${projectRef}/usage`,
			{
				headers: {
					Authorization: `Bearer ${supabaseApiKey}`,
					"Content-Type": "application/json",
				},
			},
		);

		if (!response.ok) {
			logger.error("Supabase API エラー", { status: response.status });
			return null;
		}

		const data = (await response.json()) as Record<string, unknown>;

		// APIレスポンスのバリデーション
		if (!Array.isArray(data.usage)) {
			logger.warn("Supabase API レスポンスが無効です");
			// デフォルト値を返す
			return {
				database: { usageBytes: 0 },
				storage: { usageBytes: 0 },
				totalCost: 0,
			};
		}

		// 使用状況メトリクスから db_size と storage_size を抽出
		const usageArray =
			(data.usage as Array<{ metric?: string; usage?: number }>) || [];

		let databaseUsageBytes = 0;
		let storageUsageBytes = 0;

		for (const item of usageArray) {
			if (item.metric === "db_size") {
				databaseUsageBytes = item.usage || 0;
			} else if (item.metric === "storage_size") {
				storageUsageBytes = item.usage || 0;
			}
		}

		logger.info("Supabase 使用状況を取得しました", {
			databaseUsageBytes,
			storageUsageBytes,
		});

		return {
			database: { usageBytes: databaseUsageBytes },
			storage: { usageBytes: storageUsageBytes },
			totalCost: 0, // 実装時に計算
		};
	} catch (error) {
		logger.error("Supabase 情報取得エラー:", error);
		return null;
	}
}

/**
 * すべてのクラウドサービスの請求情報を集約する
 * @returns 統合された請求情報
 */
export async function fetchAllBillingData(): Promise<BillingData> {
	const [flyIo, cloudflare, supabase] = await Promise.all([
		fetchFlyMeterData(),
		fetchCloudflareR2Data(),
		fetchSupabaseData(),
	]);

	const totalCost =
		(flyIo?.totalCost || 0) +
		(cloudflare?.totalCost || 0) +
		(supabase?.totalCost || 0);

	return {
		date: new Date(),
		flyIo,
		cloudflare,
		supabase,
		totalCost,
	};
}
