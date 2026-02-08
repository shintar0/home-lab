import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const env = process.env.NODE_ENV || "development";
const dbName = env === "production" ? "prod.db" : "dev.db";
const dbPath = process.env.DB_PATH || join(__dirname, "..", dbName);

const db = new Database(dbPath);

// テーブル作成
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// デフォルト設定を挿入
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
	"theme",
	"light",
);

console.log(`Database initialized: ${dbPath}`);
db.close();
