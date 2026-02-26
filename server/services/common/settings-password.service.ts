import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { settings } from "../../../db/schema/common.js";

type Db = typeof import("../../db.js").db;

const PASSWORD_HASH_KEY = "auth.settings_password_hash";
const PASSWORD_SALT_KEY = "auth.settings_password_salt";

/** パスワードを HMAC-SHA256 でハッシュ化する */
const hashPassword = (password: string, salt: string): string => {
	return createHmac("sha256", salt).update(password).digest("hex");
};

/**
 * 設定パスワードを設定（初回 or 更新）
 * ソルトと HMAC ハッシュを settings テーブルに保存する
 */
export const setupSettingsPassword = async (
	db: Db,
	password: string,
): Promise<void> => {
	const salt = randomBytes(32).toString("hex");
	const hash = hashPassword(password, salt);

	await db
		.insert(settings)
		.values({ key: PASSWORD_SALT_KEY, value: salt })
		.onConflictDoUpdate({ target: settings.key, set: { value: salt } });

	await db
		.insert(settings)
		.values({ key: PASSWORD_HASH_KEY, value: hash })
		.onConflictDoUpdate({ target: settings.key, set: { value: hash } });
};

/**
 * 設定パスワードが設定済みかどうかを確認
 */
export const isSettingsPasswordConfigured = async (
	db: Db,
): Promise<boolean> => {
	const [row] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, PASSWORD_HASH_KEY));
	return !!row;
};

/**
 * 設定パスワードを検証する
 * タイミング攻撃を防ぐため timingSafeEqual を使用
 */
export const verifySettingsPassword = async (
	db: Db,
	password: string,
): Promise<boolean> => {
	const [saltRow] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, PASSWORD_SALT_KEY));

	const [hashRow] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, PASSWORD_HASH_KEY));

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
