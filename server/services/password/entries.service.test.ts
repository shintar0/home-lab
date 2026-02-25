import { beforeEach, describe, expect, it } from "vitest";
import { entries } from "../../../db/schema/password.js";
import { db } from "../../db.js";
import {
	createPasswordEntry,
	deletePasswordEntry,
	getPasswordEntries,
	toDbValues,
	toPasswordEntry,
	updatePasswordEntry,
} from "./entries.service.js";

describe("password.entries.service", () => {
	beforeEach(async () => {
		await db.delete(entries);
	});

	describe("getPasswordEntries", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getPasswordEntries(db);
			expect(result).toEqual([]);
		});

		it("複数のエントリを正しく取得できる", async () => {
			const entriesData = [
				{
					service_name: "Entry 1",
					login_id: "user1",
					password: "pass1",
					login_type: "id_pw",
					url: null,
					provider: null,
					linked_account: null,
					description: null,
					memo: null,
				},
				{
					service_name: "Entry 2",
					login_id: "user2",
					password: "pass2",
					login_type: "id_pw",
					url: null,
					provider: null,
					linked_account: null,
					description: null,
					memo: null,
				},
			];
			await db.insert(entries).values(entriesData).returning();
			const result = await getPasswordEntries(db);
			expect(result.length).toBe(2);
		});
	});

	describe("createPasswordEntry", () => {
		it("エントリを新規作成する", async () => {
			const newEntry = {
				serviceName: "New Entry",
				url: "https://example.com",
				credential: {
					loginType: "id_pw" as const,
					loginId: "newuser",
					password: "newpass",
				},
				memo: undefined,
			};
			const createdEntry = await createPasswordEntry(newEntry, db);
			expect(createdEntry.serviceName).toBe("New Entry");
			expect(createdEntry.credential.loginType).toBe("id_pw");
			expect(createdEntry.url).toBe("https://example.com");
		});
	});

	describe("updatePasswordEntry", () => {
		it("エントリを更新する", async () => {
			const entryData = {
				service_name: "Original Entry",
				login_id: "originaluser",
				password: "originalpass",
				login_type: "id_pw",
				url: null,
				provider: null,
				linked_account: null,
				description: null,
				memo: null,
			};
			const [created] = await db.insert(entries).values(entryData).returning();
			const updatedData = {
				serviceName: "Updated Entry",
				credential: {
					loginType: "id_pw" as const,
					loginId: "updateduser",
					password: "updatedpass",
				},
				memo: undefined,
			};
			const updatedEntry = await updatePasswordEntry(
				created.id,
				updatedData,
				db,
			);
			expect(updatedEntry.serviceName).toBe("Updated Entry");
		});
	});

	describe("deletePasswordEntry", () => {
		it("エントリを削除する", async () => {
			const entryData = {
				service_name: "Entry to Delete",
				login_id: "tobedeleted",
				password: "deletepass",
				login_type: "id_pw",
				url: null,
				provider: null,
				linked_account: null,
				description: null,
				memo: null,
			};
			const [created] = await db.insert(entries).values(entryData).returning();
			await deletePasswordEntry(created.id, db);
			const result = await getPasswordEntries(db);
			expect(result).toEqual([]);
		});
	});

	describe("toDbValues", () => {
		it("リクエストボディをDB挿入用の形式に変換する", () => {
			const body = {
				serviceName: "Test Entry",
				credential: {
					loginType: "id_pw" as const,
					loginId: "testuser",
					password: "testpass",
				},
				memo: undefined,
			};
			const dbValues = toDbValues(body);
			expect(dbValues).toEqual({
				service_name: "Test Entry",
				login_id: "testuser",
				password: "testpass",
				login_type: "id_pw",
				url: null,
				provider: null,
				linked_account: null,
				description: null,
				memo: null,
			});
		});
	});

	describe("toPasswordEntry", () => {
		it("DBの行をフロントエンドの形式に変換する", () => {
			const dbRow = {
				id: 1,
				service_name: "Test Entry",
				login_id: "testuser",
				password: "testpass",
				login_type: "id_pw",
				url: null,
				provider: null,
				linked_account: null,
				description: null,
				memo: null,
				created_at: new Date(),
				updated_at: new Date(),
			};
			const entry = toPasswordEntry(dbRow);
			expect(entry).toEqual(
				expect.objectContaining({
					id: 1,
					serviceName: "Test Entry",
				}),
			);
		});
	});
});
