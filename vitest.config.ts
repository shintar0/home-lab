import dotenv from "dotenv";
import { defineConfig } from "vitest/config";

dotenv.config({ path: ".env.dev" });

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			exclude: [
				"node_modules/**",
				"dist-backend/**",
				"dist-frontend/**",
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
		projects: [
			{
				extends: true,
				test: {
					name: "🧩 common",
					include: ["server/**/common/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "💰 money",
					include: ["server/**/money/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🍳 recipe",
					include: ["server/**/recipe/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "⛳ golf",
					include: ["server/**/golf/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🌱 growth",
					include: ["server/**/growth/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🔐 password",
					include: ["server/**/password/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🔑 authentication",
					include: ["server/**/authentication/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🎉 anniversary",
					include: ["server/**/anniversary/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🔔 notify",
					include: ["server/**/notify/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "📍 spot",
					include: ["server/**/spot/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🔖 bookmark",
					include: ["server/**/bookmark/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "⛓️ chain",
					include: ["server/**/chain/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "📚 manga",
					include: ["server/**/manga/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🎬 movie",
					include: ["server/**/movie/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🀄 mahjong",
					include: ["server/**/mahjong/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🏠 home",
					include: ["server/**/home/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "📧 mail",
					include: ["server/**/mail/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "🎤 karaoke",
					include: ["server/**/karaoke/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "📚 lib",
					include: ["server/lib/**/*.test.ts"],
					fileParallelism: true,
				},
			},
			{
				extends: true,
				test: {
					name: "💹 investment",
					include: [
						"server/**/investment/**/*.test.ts",
						"server/services/notify/investmentTrust.notify.service.test.ts",
					],
					fileParallelism: true,
				},
			},
		],
	},
});
