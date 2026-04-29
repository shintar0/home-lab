import type {
	Entries,
	PasswordEntry,
	SocialProvider,
} from "../../../types/password.js";
import type { PasswordEntryBody } from "../../../validations/password/entries.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	EntriesRepository,
	FindAllOptions,
} from "../../repositories/password/entries.repository.js";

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
 */
export const getPasswordEntries = async (
	repo: EntriesRepository,
	options: FindAllOptions = {},
): Promise<PasswordEntry[]> => {
	const rows = await repo.findAll(options);
	return rows.map(toPasswordEntry);
};

/**
 * [新規作成] パスワードエントリを新規作成
 */
export const createPasswordEntry = async (
	body: PasswordEntryBody,
	repo: EntriesRepository,
): Promise<PasswordEntry> => {
	const values = toDbValues(body);
	const row = await repo.create(values);
	return toPasswordEntry(row);
};

/**
 * [更新] パスワードエントリを更新
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const updatePasswordEntry = async (
	id: number,
	body: PasswordEntryBody,
	repo: EntriesRepository,
): Promise<PasswordEntry> => {
	const values = toDbValues(body);
	const row = await repo.update(id, values);
	if (!row) {
		throw new NotFoundError(`Password entry with ID ${id} not found.`);
	}
	return toPasswordEntry(row);
};

/**
 * [削除] パスワードエントリを削除
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const deletePasswordEntry = async (
	id: number,
	repo: EntriesRepository,
): Promise<void> => {
	const found = await repo.delete(id);
	if (!found) {
		throw new NotFoundError(`Password entry with ID ${id} not found.`);
	}
};
