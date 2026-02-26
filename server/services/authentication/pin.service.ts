import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { settings } from "../../../db/schema/common.js";

type Db = typeof import("../../db.js").db;

const PIN_HASH_KEY = "auth.pin_hash";
const PIN_SALT_KEY = "auth.pin_salt";

/** PIN を HMAC-SHA256 でハッシュ化する */
const hashPin = (pin: string, salt: string): string => {
	return createHmac("sha256", salt).update(pin).digest("hex");
};

/**
 * PIN を設定（初回 or 更新）
 * ソルトと HMAC ハッシュを settings テーブルに保存する
 */
export const setupPin = async (db: Db, pin: string) => {
	const salt = randomBytes(32).toString("hex");
	const hash = hashPin(pin, salt);

	// upsert で設定を保存
	await db
		.insert(settings)
		.values({ key: PIN_SALT_KEY, value: salt })
		.onConflictDoUpdate({ target: settings.key, set: { value: salt } });

	await db
		.insert(settings)
		.values({ key: PIN_HASH_KEY, value: hash })
		.onConflictDoUpdate({ target: settings.key, set: { value: hash } });

	return { success: true };
};

/**
 * PIN が設定済みかどうかを確認
 */
export const isPinConfigured = async (db: Db): Promise<boolean> => {
	const [row] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, PIN_HASH_KEY));
	return !!row;
};

/**
 * PIN を検証する
 * タイミング攻撃を防ぐため timingSafeEqual を使用
 */
export const verifyPin = async (db: Db, pin: string): Promise<boolean> => {
	const [saltRow] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, PIN_SALT_KEY));

	const [hashRow] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, PIN_HASH_KEY));

	if (!saltRow?.value || !hashRow?.value) {
		return false;
	}

	const inputHash = hashPin(pin, saltRow.value);
	const storedHash = hashRow.value;

	// 長さが一致しない場合は同一長のバッファで比較してタイミングリークを防ぐ
	if (inputHash.length !== storedHash.length) {
		return false;
	}

	return timingSafeEqual(
		Buffer.from(inputHash, "hex"),
		Buffer.from(storedHash, "hex"),
	);
};
