import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";
import {
	deleteMailBlacklist,
	getBlacklistedEmails,
	getMailBlacklist,
	insertMailBlacklist,
	updateMailBlacklist,
} from "./mailBlacklist.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のブラックリスト行データ */
const makeEntry = (
	overrides: Partial<{
		id: number;
		email: string;
		memo: string | null;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	email: "test@example.com",
	memo: null,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MailBlacklistRepository> = {},
): MailBlacklistRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findAllEmails: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeEntry()),
	update: vi.fn().mockResolvedValue(makeEntry()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMailBlacklist
// ----------------------------------------------------------------
describe("getMailBlacklist", () => {
	it("ブラックリスト一覧を返す", async () => {
		const entry = makeEntry();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([entry]) });
		const result = await getMailBlacklist(repo);
		expect(result).toHaveLength(1);
		expect(result[0].email).toBe("test@example.com");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getMailBlacklist(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getBlacklistedEmails
// ----------------------------------------------------------------
describe("getBlacklistedEmails", () => {
	it("メールアドレスの一覧を返す", async () => {
		const repo = mockRepo({
			findAllEmails: vi
				.fn()
				.mockResolvedValue(["a@example.com", "b@example.com"]),
		});
		const result = await getBlacklistedEmails(repo);
		expect(result).toEqual(["a@example.com", "b@example.com"]);
	});

	it("登録がない場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getBlacklistedEmails(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// insertMailBlacklist
// ----------------------------------------------------------------
describe("insertMailBlacklist", () => {
	it("作成されたエントリを返す", async () => {
		const entry = makeEntry({ email: "new@example.com" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(entry) });
		const result = await insertMailBlacklist(repo, {
			email: "new@example.com",
		});
		expect(result.email).toBe("new@example.com");
	});

	it("memo 付きで作成できる", async () => {
		const entry = makeEntry({ memo: "テストメモ" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(entry) });
		const result = await insertMailBlacklist(repo, {
			email: "memo@example.com",
			memo: "テストメモ",
		});
		expect(result.memo).toBe("テストメモ");
	});
});

// ----------------------------------------------------------------
// updateMailBlacklist
// ----------------------------------------------------------------
describe("updateMailBlacklist", () => {
	it("更新されたエントリを返す", async () => {
		const entry = makeEntry({ email: "updated@example.com" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(entry) });
		const result = await updateMailBlacklist(repo, 1, {
			email: "updated@example.com",
		});
		expect(result.email).toBe("updated@example.com");
		expect(repo.update).toHaveBeenCalledWith(1, {
			email: "updated@example.com",
		});
	});

	it("Repository が null を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(null) });
		await expect(
			updateMailBlacklist(repo, 999, { email: "x@example.com" }),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteMailBlacklist
// ----------------------------------------------------------------
describe("deleteMailBlacklist", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMailBlacklist(repo, 1)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMailBlacklist(repo, 999)).rejects.toThrow(NotFoundError);
	});
});
