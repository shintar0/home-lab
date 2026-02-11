import { defineConfig } from "drizzle-kit";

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
		ssl: false,
	},
});
