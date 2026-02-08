import Database from "better-sqlite3";

/**
 * テスト用のインメモリDBを作成・初期化する
 */
export function createTestDb(): Database.Database {
	const db = new Database(":memory:");

	// テーブル作成
	db.exec(`
    CREATE TABLE settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

	return db;
}

/**
 * テスト用DBをクリーンアップする
 */
export function cleanupTestDb(db: Database.Database): void {
	db.close();
}
