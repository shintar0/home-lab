import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Supabase などの本番 DB は SSL 必須のため NODE_ENV で切り替える
const ssl =
	process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false;

const pool = new Pool({
	host: process.env.POSTGRES_HOST ?? "default",
	port: Number(process.env.POSTGRES_PORT ?? 9999),
	user: process.env.POSTGRES_USER ?? "default",
	password: process.env.POSTGRES_PASSWORD ?? "default",
	database: process.env.POSTGRES_DB ?? "default",
	ssl,
	// 256MB 環境でのメモリ節約のため接続数を制限
	max: 3,
	idleTimeoutMillis: 30000,
});

export const db = drizzle(pool);
