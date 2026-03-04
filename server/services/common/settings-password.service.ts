import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { settings } from "../../../db/schema/common.js";

type Db = typeof import("../../db.js").db;

const PASSWORD_HASH_KEY = "auth.settings_password_hash";
const PASSWORD_SALT_KEY = "auth.settings_password_salt";

/** スーパーシークレットモード専用のパスワードキー */
export const SUPER_SECRET_HASH_KEY = "auth.super_secret_password_hash";
export const SUPER_SECRET_SALT_KEY = "auth.super_secret_password_salt";

/** パスワードを HMAC-SHA256 でハッシュ化する */
const hashPassword = (password: string, salt: string): string => {
	return createHmac("sha256", salt).update(password).digest("hex");
};

/**
 * 指定キーでパスワードを設定（初回 or 更新）
 * ソルトと HMAC ハッシュを settings テーブルに保存する
 */
const setupPasswordByKey = async (
	db: Db,
	password: string,
	hashKey: string,
	saltKey: string,
): Promise<void> => {
	const salt = randomBytes(32).toString("hex");
	const hash = hashPassword(password, salt);

	await db
		.insert(settings)
		.values({ key: saltKey, value: salt })
		.onConflictDoUpdate({ target: settings.key, set: { value: salt } });

	await db
		.insert(settings)
		.values({ key: hashKey, value: hash })
		.onConflictDoUpdate({ target: settings.key, set: { value: hash } });
};

/**
 * 指定キーでパスワードが設定済みかどうかを確認
 */
const isPasswordConfiguredByKey = async (
	db: Db,
	hashKey: string,
): Promise<boolean> => {
	const [row] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, hashKey));
	return !!row;
};

/**
 * 指定キーでパスワードを検証する
 * タイミング攻撃を防ぐため timingSafeEqual を使用
 */
const verifyPasswordByKey = async (
	db: Db,
	password: string,
	hashKey: string,
	saltKey: string,
): Promise<boolean> => {
	const [saltRow] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, saltKey));

	const [hashRow] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, hashKey));

	if (!saltRow?.value || !hashRow?.value) {
		return false;
	}

	const inputHash = hashPassword(password, saltRow.value);
	const storedHash = hashRow.value;

	if (inputHash.length !== storedHash.length) {
		return false;
	}

	return timingSafeEqual(
		Buffer.from(inputHash, "hex"),
		Buffer.from(storedHash, "hex"),
	);
};

/**
 * 設定パスワードを設定（初回 or 更新）
 * ソルトと HMAC ハッシュを settings テーブルに保存する
 */
export const setupSettingsPassword = async (
	db: Db,
	password: string,
): Promise<void> => {
	return setupPasswordByKey(db, password, PASSWORD_HASH_KEY, PASSWORD_SALT_KEY);
};

/**
 * 設定パスワードが設定済みかどうかを確認
 */
export const isSettingsPasswordConfigured = async (
	db: Db,
): Promise<boolean> => {
	return isPasswordConfiguredByKey(db, PASSWORD_HASH_KEY);
};

/**
 * 設定パスワードを検証する
 * タイミング攻撃を防ぐため timingSafeEqual を使用
 */
export const verifySettingsPassword = async (
	db: Db,
	password: string,
): Promise<boolean> => {
	return verifyPasswordByKey(
		db,
		password,
		PASSWORD_HASH_KEY,
		PASSWORD_SALT_KEY,
	);
};

// ---- スーパーシークレットパスワード ----

/**
 * スーパーシークレットパスワードを設定（初回 or 更新）
 */
export const setupSuperSecretPassword = async (
	db: Db,
	password: string,
): Promise<void> => {
	return setupPasswordByKey(
		db,
		password,
		SUPER_SECRET_HASH_KEY,
		SUPER_SECRET_SALT_KEY,
	);
};

/**
 * スーパーシークレットパスワードが設定済みかどうかを確認
 */
export const isSuperSecretPasswordConfigured = async (
	db: Db,
): Promise<boolean> => {
	return isPasswordConfiguredByKey(db, SUPER_SECRET_HASH_KEY);
};

/**
 * スーパーシークレットパスワードを検証する
 */
export const verifySuperSecretPassword = async (
	db: Db,
	password: string,
): Promise<boolean> => {
	return verifyPasswordByKey(
		db,
		password,
		SUPER_SECRET_HASH_KEY,
		SUPER_SECRET_SALT_KEY,
	);
};
