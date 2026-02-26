import { beforeEach, describe, expect, it } from "vitest";
import { files } from "../../../db/schema/note.js";
import { db } from "../../db.js";
import {
	createNoteFile,
	deleteNoteFile,
	getNoteFile,
	getNoteFiles,
	toNoteFile,
	updateNoteFile,
} from "./files.service.js";

describe("note.files.service", () => {
	beforeEach(async () => {
		await db.delete(files);
	});

	describe("getNoteFiles", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getNoteFiles(db);
			expect(result).toEqual([]);
		});

		it("複数のファイルを正しく取得できる", async () => {
			await db.insert(files).values([
				{ name: "file1.md", content: "# File 1" },
				{ name: "file2.md", content: "# File 2" },
			]);
			const result = await getNoteFiles(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getNoteFile", () => {
		it("指定IDのファイルを取得できる", async () => {
			const [created] = await db
				.insert(files)
				.values({ name: "note.md", content: "Hello World" })
				.returning();
			const result = await getNoteFile(created.id, db);
			expect(result.name).toBe("note.md");
			expect(result.content).toBe("Hello World");
		});

		it("存在しないIDでNotFoundErrorをスローする", async () => {
			await expect(getNoteFile(9999, db)).rejects.toThrow(
				"Note file with ID 9999 not found.",
			);
		});
	});

	describe("createNoteFile", () => {
		it("ファイルを新規作成できる", async () => {
			const created = await createNoteFile(
				{ name: "new.md", content: "# New" },
				db,
			);
			expect(created.name).toBe("new.md");
			expect(created.content).toBe("# New");
		});

		it("contentが空文字でもファイルを作成できる", async () => {
			const created = await createNoteFile(
				{ name: "empty.md", content: "" },
				db,
			);
			expect(created.content).toBe("");
		});
	});

	describe("updateNoteFile", () => {
		it("ファイルを更新できる", async () => {
			const [created] = await db
				.insert(files)
				.values({ name: "old.md", content: "old" })
				.returning();
			const updated = await updateNoteFile(
				created.id,
				{ name: "updated.md", content: "updated" },
				db,
			);
			expect(updated.name).toBe("updated.md");
			expect(updated.content).toBe("updated");
		});

		it("存在しないIDでNotFoundErrorをスローする", async () => {
			await expect(
				updateNoteFile(9999, { name: "ghost.md", content: "ghost" }, db),
			).rejects.toThrow("Note file with ID 9999 not found.");
		});
	});

	describe("deleteNoteFile", () => {
		it("ファイルを削除できる", async () => {
			const [created] = await db
				.insert(files)
				.values({ name: "delete.md", content: "bye" })
				.returning();
			await deleteNoteFile(created.id, db);
			const result = await getNoteFiles(db);
			expect(result).toEqual([]);
		});

		it("存在しないIDでNotFoundErrorをスローする", async () => {
			await expect(deleteNoteFile(9999, db)).rejects.toThrow(
				"Note file with ID 9999 not found.",
			);
		});
	});

	describe("toNoteFile", () => {
		it("DBの行をフロントエンドの形式に変換する", () => {
			const now = new Date();
			const row = {
				id: 1,
				name: "memo.md",
				content: "# Memo",
				created_at: now,
				updated_at: now,
			};
			const result = toNoteFile(row);
			expect(result).toEqual({
				id: 1,
				name: "memo.md",
				content: "# Memo",
				created_at: now.toISOString(),
				updated_at: now.toISOString(),
			});
		});
	});
});
