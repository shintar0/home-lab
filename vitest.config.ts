import dotenv from "dotenv";
import { defineConfig } from "vitest/config";

dotenv.config({ path: ".env.test" });

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			exclude: [
				"node_modules/**",
				"dist/**",
				"dist-client/**",
				"src/**", // フロントエンドコード
				"**/*.config.{js,ts}",
				"**/*.d.ts",
				"scripts/**",
				"server/index.ts", // エントリーポイント
				"server/logger.ts", // ロガー設定
				"server/db.ts", // DB接続（テストで直接カバー）
			],
			include: ["server/**/*.ts"],
			// service層は100%必須
			thresholds: {
				lines: 90,
				functions: 90,
				branches: 85,
				statements: 90,
			},
		},
		include: ["server/**/*.test.ts"],
		fileParallelism: false,
	},
});
