import { defineConfig } from "drizzle-kit";

export default defineConfig({
	schema: "./db/schema",
	out: "./db/migrations",
	dialect: "postgresql",
	dbCredentials: {
		host: "postgres",
		port: 5432,
		user: "postgres",
		password: "postgres",
		database: "postgres",
		ssl: false,
	},
});
