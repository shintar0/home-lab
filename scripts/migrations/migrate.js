import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { execSync } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const migrationFile = process.argv[2];

if (!migrationFile) {
	console.error("Usage: node scripts/migrations/migrate.js <migration-file>");
	console.error("Example: pnpm db:migrate sample");
	process.exit(1);
}

const migrationPath = join(__dirname, `${migrationFile}.js`);

console.log(`Running migration: ${migrationFile}`);
console.log(`Path: ${migrationPath}`);

try {
	const env = process.env.NODE_ENV || "development";
	const command = `node ${migrationPath}`;

	if (env === "production") {
		console.warn("WARNING: Running migration in production mode!");
		console.warn(`Environment: ${env}`);
	}

	const _output = execSync(command, { stdio: "inherit" });
} catch (error) {
	console.error(`Migration failed: ${error.message}`);
	process.exit(1);
}
