import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({
	host: process.env.POSTGRES_HOST ?? "default",
	port: Number(process.env.POSTGRES_PORT ?? 9999),
	user: process.env.POSTGRES_USER ?? "default",
	password: process.env.POSTGRES_PASSWORD ?? "default",
	database: process.env.POSTGRES_DB ?? "default",
});

export const db = drizzle(pool);
