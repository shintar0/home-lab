import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const env = process.env.NODE_ENV || "development";
const dbName = env === "production" ? "prod.db" : "dev.db";
const dbPath = process.env.DB_PATH || join(__dirname, "..", dbName);

export const db = new Database(dbPath);

// WALモードを有効にして並行アクセスを改善
db.pragma("journal_mode = WAL");
