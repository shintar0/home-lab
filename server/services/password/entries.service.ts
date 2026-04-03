import { and, eq, ilike, or } from "drizzle-orm";
import { entries } from "../../../db/schema/password.js";
import type {
	Entries,
	PasswordEntry,
	SocialProvider,
} from "../../../types/password.js";
import type { PasswordEntryBody } from "../../../validations/password/entries.js";
import { NotFoundError } from "../../errors/NotFoundError.js";

/** DBの行をフロントエンドの PasswordEntry 型に変換する */
export function toPasswordEntry(row: Entries): PasswordEntry {
	const base = {
		id: row.id,
		serviceName: row.service_name,
		url: row.url ?? undefined,
		memo: row.memo ?? undefined,
		createdAt: row.created_at.toISOString(),
		updatedAt: row.updated_at.toISOString(),
	};

	if (row.login_type === "id_pw") {
		return {
			...base,
			credential: {
				loginType: "id_pw",
				loginId: row.login_id ?? "",
				password: row.password ?? "",
			},
		};
	}

	if (row.login_type === "social") {
		return {
			...base,
			credential: {
				loginType: "social",
				provider: (row.provider ?? "google") as SocialProvider,
				linkedAccount: row.linked_account ?? undefined,
			},
		};
	}

	// other
	return {
		...base,
		credential: {
			loginType: "other",
			description: row.description ?? "",
		},
	};
}

/** リクエストボディを DB への挿入/更新用データに変換する */
export function toDbValues(
	body: PasswordEntryBody,
): Omit<Entries, "id" | "created_at" | "updated_at"> {
	const base = {
		service_name: body.serviceName,
		url: body.url ?? null,
		login_type: body.credential.loginType,
		memo: body.memo ?? null,
		// 各方式以外のカラムは null でリセット
		login_id: null as string | null,
		password: null as string | null,
		provider: null as string | null,
		linked_account: null as string | null,
		description: null as string | null,
	};

	if (body.credential.loginType === "id_pw") {
		return {
			...base,
			login_id: body.credential.loginId,
			password: body.credential.password,
		};
	}

	if (body.credential.loginType === "social") {
		return {
			...base,
			provider: body.credential.provider,
			linked_account: body.credential.linkedAccount ?? null,
		};
	}

	return {
		...base,
		description: body.credential.description,
	};
}

/**
 * [一覧取得] パスワードエントリの一覧を取得
 * @param db Drizzle ORMのDBインスタンス
 * @param q サービス名・URL・ログインIDの部分一致検索文字列
 * @param loginType ログイン方式でフィルタリング
 * @returns パスワードエントリの配列
 */
export const getPasswordEntries = async (
	db: typeof import("../../db.js").db,
	q?: string,
	loginType?: "id_pw" | "social" | "other",
): Promise<PasswordEntry[]> => {
	const conditions = [];

	// ログイン方式フィルター
	if (loginType) {
		conditions.push(eq(entries.login_type, loginType));
	}

	// テキスト検索（サービス名・URL・ログインIDの部分一致）
	if (q) {
		conditions.push(
			or(
				ilike(entries.service_name, `%${q}%`),
				ilike(entries.url, `%${q}%`),
				ilike(entries.login_id, `%${q}%`),
			),
		);
	}

	const rows =
		conditions.length > 0
			? await db
					.select()
					.from(entries)
					.where(and(...conditions))
					.orderBy(entries.created_at)
			: await db.select().from(entries).orderBy(entries.created_at);

	return rows.map(toPasswordEntry);
};

/**
 * [新規作成] パスワードエントリを新規作成
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成されたパスワードエントリ
 */
export const createPasswordEntry = async (
	body: PasswordEntryBody,
	db: typeof import("../../db.js").db,
): Promise<PasswordEntry> => {
	const values = toDbValues(body);
	const result = await db.insert(entries).values(values).returning();
	return toPasswordEntry(result[0]);
};

/**
 * [更新] パスワードエントリを更新
 * @param id エントリID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新されたパスワードエントリ
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const updatePasswordEntry = async (
	id: number,
	body: PasswordEntryBody,
	db: typeof import("../../db.js").db,
): Promise<PasswordEntry> => {
	const values = toDbValues(body);
	const result = await db
		.update(entries)
		.set({ ...values, updated_at: new Date() })
		.where(eq(entries.id, id))
		.returning();

	if (result.length === 0) {
		throw new NotFoundError(`Password entry with ID ${id} not found.`);
	}
	return toPasswordEntry(result[0]);
};

/**
 * [削除] パスワードエントリを削除
 * @param id エントリID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const deletePasswordEntry = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db
		.delete(entries)
		.where(eq(entries.id, id))
		.returning({ id: entries.id });

	if (result.length === 0) {
		throw new NotFoundError(`Password entry with ID ${id} not found.`);
	}
};
