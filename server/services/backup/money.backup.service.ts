import { createHash } from "node:crypto";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import {
	assets,
	categories,
	categoryGroups,
	monthlyMemos,
	records,
} from "../../../db/schema/money.js";
import { db } from "../../db.js";
import {
	deleteObjects,
	getObjectAsString,
	listObjects,
	putObject,
} from "../../lib/r2.js";
import logger from "../../logger.js";

const gzipAsync = promisify(gzip);

const BACKUP_BUCKET = process.env.R2_BACKUP_BUCKET ?? "home-lab-backup";
/** ハッシュ記録ファイルのキー（前回との差分検知に使用） */
const HASH_KEY = "money/last_hash.txt";
/** 保持するバックアップファイルの最大件数（月3件×12か月×5年を想定） */
const MAX_BACKUP_FILES = 180;

/**
 * バックアップ対象テーブルのデータをまとめて取得し JSON 化する
 */
async function fetchAllData(): Promise<string> {
	const [
		assetsData,
		monthlyMemosData,
		recordsData,
		categoriesData,
		categoryGroupsData,
	] = await Promise.all([
		db.select().from(assets),
		db.select().from(monthlyMemos),
		db.select().from(records),
		db.select().from(categories),
		db.select().from(categoryGroups),
	]);

	return JSON.stringify({
		assets: assetsData,
		monthly_memos: monthlyMemosData,
		records: recordsData,
		categories: categoriesData,
		category_groups: categoryGroupsData,
	});
}

/**
 * 前回バックアップ時のハッシュを R2 から取得する
 * 存在しない場合は null を返す
 */
async function fetchLastHash(): Promise<string | null> {
	try {
		return await getObjectAsString(HASH_KEY, BACKUP_BUCKET);
	} catch {
		// オブジェクトが存在しない場合（初回実行など）は null を返す
		return null;
	}
}

/**
 * ハッシュを R2 に保存する
 */
async function saveHash(hash: string): Promise<void> {
	await putObject(HASH_KEY, hash, "text/plain", BACKUP_BUCKET);
}

/**
 * 圧縮済みバックアップファイルを R2 に保存する
 * キー形式: money/YYYY-MM-DD.json.gz
 */
async function uploadBackup(
	dateStr: string,
	compressed: Buffer,
): Promise<void> {
	await putObject(
		`money/${dateStr}.json.gz`,
		compressed,
		"application/gzip",
		BACKUP_BUCKET,
	);
}

/**
 * 古いバックアップファイルをローテーション削除する
 * money/*.json.gz を日付昇順に並べ、MAX_BACKUP_FILES 件を超えた古いものを削除する
 */
async function rotateBackups(): Promise<void> {
	const allKeys = await listObjects("money/", BACKUP_BUCKET);
	// ハッシュファイルを除外して日付ファイルのみ対象にする
	const backupKeys = allKeys.filter((k) => k.endsWith(".json.gz")).sort(); // YYYY-MM-DD 形式なので文字列ソートで日付昇順になる

	const deleteCount = backupKeys.length - MAX_BACKUP_FILES;
	if (deleteCount <= 0) return;

	const keysToDelete = backupKeys.slice(0, deleteCount);
	await deleteObjects(keysToDelete, BACKUP_BUCKET);
	logger.info(
		`[backup:money] 古いバックアップを ${deleteCount} 件削除しました`,
	);
}

/**
 * money テーブル群のバックアップを実行する
 *
 * 処理の流れ:
 * 1. 全テーブルのデータを取得して JSON 化
 * 2. 前回バックアップとのハッシュ比較（変更なければスキップ）
 * 3. gzip 圧縮
 * 4. R2 へアップロード（money/YYYY-MM-DD.json.gz）
 * 5. ハッシュ更新
 * 6. 古いバックアップのローテーション削除（MAX_BACKUP_FILES 件超過分）
 *
 * @returns スキップ・成功を表すステータスと概要メッセージ
 */
export async function runMoneyBackup(): Promise<{
	status: "skipped" | "success";
	message: string;
}> {
	logger.info("[backup:money] バックアップ処理を開始します");

	// 1. データ取得
	logger.info("[backup:money] データを取得中...");
	const json = await fetchAllData();
	logger.info(`[backup:money] データ取得完了 (${json.length} bytes)`);

	// 2. 差分チェック
	const currentHash = createHash("sha256").update(json).digest("hex");
	logger.info(`[backup:money] 現在のハッシュ: ${currentHash}`);

	const lastHash = await fetchLastHash();
	if (lastHash === currentHash) {
		const message = "前回と変更がないためバックアップをスキップしました";
		logger.info(`[backup:money] ${message}`);
		return { status: "skipped", message };
	}
	logger.info(
		`[backup:money] 差分あり（前回: ${lastHash ?? "なし"}）。バックアップを実行します`,
	);

	// 3. gzip 圧縮
	logger.info("[backup:money] 圧縮中...");
	const compressed = await gzipAsync(Buffer.from(json, "utf-8"));
	logger.info(`[backup:money] 圧縮完了 (${compressed.length} bytes)`);

	// 4. R2 へアップロード
	const dateStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
	logger.info(
		`[backup:money] R2 へアップロード中 (money/${dateStr}.json.gz)...`,
	);
	await uploadBackup(dateStr, compressed);
	logger.info("[backup:money] アップロード完了");

	// 5. ハッシュ更新
	await saveHash(currentHash);
	logger.info("[backup:money] ハッシュを更新しました");

	// 6. 古いバックアップのローテーション
	await rotateBackups();

	const message = `バックアップが完了しました (${dateStr}.json.gz, ${compressed.length} bytes)`;
	return { status: "success", message };
}
