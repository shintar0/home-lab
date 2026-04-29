import { describe, expect, it, vi } from "vitest";
import type { NotifiedMailRepository } from "../../repositories/mail/notifiedMail.repository.js";
import {
	getNotifiedMails,
	insertNotifiedMail,
} from "./notifiedMail.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のメール行データ */
const makeMail = (
	overrides: Partial<{
		id: number;
		message_id: string;
		from: string;
		subject: string;
		notified_at: Date;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	message_id: "msg-001",
	from: "sender@example.com",
	subject: "テスト件名",
	notified_at: now,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<NotifiedMailRepository> = {},
): NotifiedMailRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(undefined),
	...overrides,
});

// ----------------------------------------------------------------
// getNotifiedMails
// ----------------------------------------------------------------
describe("getNotifiedMails", () => {
	it("メール一覧を返す", async () => {
		const mail = makeMail();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([mail]) });
		const result = await getNotifiedMails(repo);
		expect(result).toHaveLength(1);
		expect(result[0].subject).toBe("テスト件名");
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getNotifiedMails(repo);
		expect(result).toEqual([]);
	});

	it("messageId を渡した場合に Repository へ転送される", async () => {
		const repo = mockRepo();
		await getNotifiedMails(repo, "msg-abc");
		expect(repo.findAll).toHaveBeenCalledWith("msg-abc");
	});

	it("messageId を省略した場合に Repository へ undefined が渡される", async () => {
		const repo = mockRepo();
		await getNotifiedMails(repo);
		expect(repo.findAll).toHaveBeenCalledWith(undefined);
	});
});

// ----------------------------------------------------------------
// insertNotifiedMail
// ----------------------------------------------------------------
describe("insertNotifiedMail", () => {
	it("正常に登録できた場合は何も返さない", async () => {
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(undefined) });
		await expect(
			insertNotifiedMail(repo, {
				message_id: "msg-002",
				from: "from@example.com",
				subject: "件名",
			}),
		).resolves.toBeUndefined();
	});

	it("Repository の create が呼ばれる", async () => {
		const repo = mockRepo();
		const values = {
			message_id: "msg-003",
			from: "sender@example.com",
			subject: "テスト",
		};
		await insertNotifiedMail(repo, values);
		expect(repo.create).toHaveBeenCalledWith(values);
	});
});
