/**
 * クラウドサービスの請求情報を取得するライブラリ
 */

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
		storageCost: number; // ドル
		readCost: number; // ドル
		writeCost: number; // ドル
		totalCost: number;
	}[];
	totalReadCost: number;
	totalWriteCost: number;
	totalStorageCost: number;
	totalCost: number;
}

/** Supabase の使用状況 */
export interface SupabaseData {
	database: {
		cost: number; // ドル
	};
	storage: {
		cost: number; // ドル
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
		console.warn("FLY_API_TOKEN が設定されていません");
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
			console.error(`Fly.io API エラー: ${response.status}`);
			return null;
		}

		const data = (await response.json()) as Record<string, unknown>;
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

		return { machines, totalCost };
	} catch (error) {
		console.error("Fly.io メーター取得エラー:", error);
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
		console.warn(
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
			console.error(`Cloudflare API エラー: ${response.status}`);
			return null;
		}

		const data = (await response.json()) as Record<string, unknown>;
		const bucketList = (data.result as Array<{ name: string }>) || [];

		// 各バケットの詳細情報を取得（簡易版 - 実装時に詳細情報取得可能）
		const buckets = bucketList.map((bucket: { name: string }) => ({
			name: bucket.name,
			storageCost: 0, // 実装時に計算
			readCost: 0,
			writeCost: 0,
			totalCost: 0,
		}));

		const totalReadCost = buckets.reduce(
			(sum: number, b: { readCost: number }) => sum + b.readCost,
			0,
		);
		const totalWriteCost = buckets.reduce(
			(sum: number, b: { writeCost: number }) => sum + b.writeCost,
			0,
		);
		const totalStorageCost = buckets.reduce(
			(sum: number, b: { storageCost: number }) => sum + b.storageCost,
			0,
		);

		return {
			buckets,
			totalReadCost,
			totalWriteCost,
			totalStorageCost,
			totalCost: totalReadCost + totalWriteCost + totalStorageCost,
		};
	} catch (error) {
		console.error("Cloudflare R2 情報取得エラー:", error);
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
		console.warn(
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
			console.error(`Supabase API エラー: ${response.status}`);
			return null;
		}

		const data = (await response.json()) as Record<
			string,
			Record<string, number>
		>;

		return {
			database: {
				cost: (data.database_size as Record<string, number>)?.cost || 0,
			},
			storage: {
				cost: (data.storage_size as Record<string, number>)?.cost || 0,
			},
			totalCost:
				((data.database_size as Record<string, number>)?.cost || 0) +
				((data.storage_size as Record<string, number>)?.cost || 0),
		};
	} catch (error) {
		console.error("Supabase 情報取得エラー:", error);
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
