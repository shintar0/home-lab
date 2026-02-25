import { defineConfig } from "drizzle-kit";

// Supabase への接続は SSL 必須のため POSTGRES_SSL 環境変数で制御する
// ssl を単なる boolean ではなく、検証スキップの設定にする
const ssl =
	process.env.POSTGRES_SSL === "true" ? { rejectUnauthorized: false } : false;

export default defineConfig({
	schema: "./db/schema",
	out: "./db/migrations",
	dialect: "postgresql",
	dbCredentials: {
		host: process.env.POSTGRES_HOST || "localhost",
		port: Number(process.env.POSTGRES_PORT) || 5555,
		user: process.env.POSTGRES_USER || "user",
		password: process.env.POSTGRES_PASSWORD || "password",
		database: process.env.POSTGRES_DB || "database",
		ssl: ssl,
	},
});
