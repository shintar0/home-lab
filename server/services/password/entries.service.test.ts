import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { EntriesRepository } from "../../repositories/password/entries.repository.js";
import {
	createPasswordEntry,
	deletePasswordEntry,
	getPasswordEntries,
	toDbValues,
	toPasswordEntry,
	updatePasswordEntry,
} from "./entries.service.js";

/** モック用の DB 行データ */
const makeRow = (
	overrides: Partial<{
		id: number;
		service_name: string;
		url: string | null;
		login_type: string;
		login_id: string | null;
		password: string | null;
		provider: string | null;
		linked_account: string | null;
		description: string | null;
		memo: string | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	service_name: "Test Service",
	url: null,
	login_type: "id_pw",
	login_id: "testuser",
	password: "testpass",
	provider: null,
	linked_account: null,
	description: null,
	memo: null,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<EntriesRepository> = {},
): EntriesRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeRow()),
	update: vi.fn().mockResolvedValue(makeRow()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// toPasswordEntry
// ----------------------------------------------------------------
describe("toPasswordEntry", () => {
	it("id_pw 方式のエントリを変換する", () => {
		const row = makeRow({
			login_type: "id_pw",
			login_id: "user",
			password: "pass",
		});
		const result = toPasswordEntry(row);
		expect(result.id).toBe(1);
		expect(result.serviceName).toBe("Test Service");
		expect(result.credential.loginType).toBe("id_pw");
		if (result.credential.loginType === "id_pw") {
			expect(result.credential.loginId).toBe("user");
			expect(result.credential.password).toBe("pass");
		}
	});

	it("social 方式のエントリを変換する", () => {
		const row = makeRow({
			login_type: "social",
			provider: "google",
			linked_account: "user@example.com",
		});
		const result = toPasswordEntry(row);
		expect(result.credential.loginType).toBe("social");
		if (result.credential.loginType === "social") {
			expect(result.credential.provider).toBe("google");
			expect(result.credential.linkedAccount).toBe("user@example.com");
		}
	});

	it("other 方式のエントリを変換する", () => {
		const row = makeRow({
			login_type: "other",
			description: "ハードウェアトークン",
		});
		const result = toPasswordEntry(row);
		expect(result.credential.loginType).toBe("other");
		if (result.credential.loginType === "other") {
			expect(result.credential.description).toBe("ハードウェアトークン");
		}
	});

	it("url と memo が null の場合は undefined になる", () => {
		const row = makeRow({ url: null, memo: null });
		const result = toPasswordEntry(row);
		expect(result.url).toBeUndefined();
		expect(result.memo).toBeUndefined();
	});
});

// ----------------------------------------------------------------
// toDbValues
// ----------------------------------------------------------------
describe("toDbValues", () => {
	it("id_pw 方式のボディを変換する", () => {
		const body = {
			serviceName: "My Service",
			credential: {
				loginType: "id_pw" as const,
				loginId: "user",
				password: "pass",
			},
			memo: undefined,
		};
		const result = toDbValues(body);
		expect(result.service_name).toBe("My Service");
		expect(result.login_type).toBe("id_pw");
		expect(result.login_id).toBe("user");
		expect(result.password).toBe("pass");
		// 他方式のカラムは null でリセットされる
		expect(result.provider).toBeNull();
		expect(result.description).toBeNull();
	});

	it("social 方式のボディを変換する", () => {
		const body = {
			serviceName: "Social Service",
			credential: { loginType: "social" as const, provider: "github" as const },
			memo: undefined,
		};
		const result = toDbValues(body);
		expect(result.login_type).toBe("social");
		expect(result.provider).toBe("github");
		expect(result.login_id).toBeNull();
		expect(result.password).toBeNull();
	});

	it("other 方式のボディを変換する", () => {
		const body = {
			serviceName: "Other Service",
			credential: { loginType: "other" as const, description: "説明" },
			memo: undefined,
		};
		const result = toDbValues(body);
		expect(result.login_type).toBe("other");
		expect(result.description).toBe("説明");
		expect(result.login_id).toBeNull();
	});
});

// ----------------------------------------------------------------
// getPasswordEntries
// ----------------------------------------------------------------
describe("getPasswordEntries", () => {
	it("Repository から取得した行を PasswordEntry の配列に変換して返す", async () => {
		const row = makeRow();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([row]) });
		const result = await getPasswordEntries(repo);
		expect(result).toHaveLength(1);
		expect(result[0].serviceName).toBe("Test Service");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getPasswordEntries(repo);
		expect(result).toEqual([]);
	});

	it("オプションを Repository に渡す", async () => {
		const repo = mockRepo();
		await getPasswordEntries(repo, { q: "test", loginType: "id_pw" });
		expect(repo.findAll).toHaveBeenCalledWith({
			q: "test",
			loginType: "id_pw",
		});
	});
});

// ----------------------------------------------------------------
// createPasswordEntry
// ----------------------------------------------------------------
describe("createPasswordEntry", () => {
	it("作成されたエントリを PasswordEntry に変換して返す", async () => {
		const row = makeRow({ service_name: "New Service" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(row) });
		const body = {
			serviceName: "New Service",
			credential: { loginType: "id_pw" as const, loginId: "u", password: "p" },
			memo: undefined,
		};
		const result = await createPasswordEntry(body, repo);
		expect(result.serviceName).toBe("New Service");
	});
});

// ----------------------------------------------------------------
// updatePasswordEntry
// ----------------------------------------------------------------
describe("updatePasswordEntry", () => {
	it("更新されたエントリを PasswordEntry に変換して返す", async () => {
		const row = makeRow({ service_name: "Updated Service" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(row) });
		const body = {
			serviceName: "Updated Service",
			credential: { loginType: "id_pw" as const, loginId: "u", password: "p" },
			memo: undefined,
		};
		const result = await updatePasswordEntry(1, body, repo);
		expect(result.serviceName).toBe("Updated Service");
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		const body = {
			serviceName: "x",
			credential: { loginType: "id_pw" as const, loginId: "u", password: "p" },
			memo: undefined,
		};
		await expect(updatePasswordEntry(999, body, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deletePasswordEntry
// ----------------------------------------------------------------
describe("deletePasswordEntry", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deletePasswordEntry(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deletePasswordEntry(999, repo)).rejects.toThrow(NotFoundError);
	});
});
