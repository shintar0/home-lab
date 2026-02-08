import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const env = process.env.NODE_ENV || "development";
const dbName = env === "production" ? "prod.db" : "dev.db";
const dbPath = process.env.DB_PATH || join(__dirname, "../../", dbName);

const db = new Database(dbPath);

db.exec(`
    -- トランザクション
    BEGIN TRANSACTION;
    
    -- ここにマイグレーションのSQLを記述（このファイルはサンプルなのでsettingsの件数を取得するSQL文）
    select COUNT(*) as count from settings;
    
    -- トランザクション完了
    COMMIT;
`);

console.log(
	`sample migration applied successfully.（This is a sample migration, so it does not make any changes）`,
);
db.close();
