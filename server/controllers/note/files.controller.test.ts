import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { files } from "../../../db/schema/note.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createNoteFile,
	deleteNoteFile,
	getAllNoteFiles,
	getNoteFile,
	updateNoteFile,
} from "./files.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/notes", asyncHandler(getAllNoteFiles));
app.get("/api/notes/:id", asyncHandler(getNoteFile));
app.post("/api/notes", asyncHandler(createNoteFile));
app.put("/api/notes/:id", asyncHandler(updateNoteFile));
app.delete("/api/notes/:id", asyncHandler(deleteNoteFile));
app.use(errorHandler);

describe("note.files.controller", () => {
	beforeEach(async () => {
		await db.delete(files);
	});

	describe("GET /api/notes", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/notes");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("ファイルの一覧を返す", async () => {
			await db.insert(files).values({ name: "memo.md", content: "# Hello" });

			const res = await request(app).get("/api/notes");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("memo.md");
			expect(res.body[0].content).toBe("# Hello");
		});
	});

	describe("GET /api/notes/:id", () => {
		it("ファイルを1件返す", async () => {
			const inserted = await db
				.insert(files)
				.values({ name: "note.md", content: "Hello World" })
				.returning();

			const res = await request(app).get(`/api/notes/${inserted[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("note.md");
			expect(res.body.content).toBe("Hello World");
		});

		it("存在しないIDでエラーを返す", async () => {
			const res = await request(app).get("/api/notes/9999");
			expect(res.status).toBe(404);
		});

		it("無効なIDパラメータでエラーを返す", async () => {
			const res = await request(app).get("/api/notes/invalid");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/notes", () => {
		it("ファイルを新規作成する", async () => {
			const res = await request(app)
				.post("/api/notes")
				.send({ name: "new.md", content: "# New File" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("new.md");
			expect(res.body.content).toBe("# New File");
		});

		it("contentが空文字でも作成できる", async () => {
			const res = await request(app)
				.post("/api/notes")
				.send({ name: "empty.md", content: "" });
			expect(res.status).toBe(201);
			expect(res.body.content).toBe("");
		});

		it("無効なリクエストボディでエラーを返す", async () => {
			const res = await request(app)
				.post("/api/notes")
				.send({ invalid: "data" });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/notes/:id", () => {
		it("ファイルを更新する", async () => {
			const inserted = await db
				.insert(files)
				.values({ name: "old.md", content: "old content" })
				.returning();

			const res = await request(app)
				.put(`/api/notes/${inserted[0].id}`)
				.send({ name: "updated.md", content: "updated content" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("updated.md");
			expect(res.body.content).toBe("updated content");
		});

		it("存在しないIDでエラーを返す", async () => {
			const res = await request(app)
				.put("/api/notes/9999")
				.send({ name: "ghost.md", content: "ghost" });
			expect(res.status).toBe(404);
		});

		it("無効なリクエストボディでエラーを返す", async () => {
			const inserted = await db
				.insert(files)
				.values({ name: "old.md", content: "old" })
				.returning();

			const res = await request(app)
				.put(`/api/notes/${inserted[0].id}`)
				.send({ invalid: "data" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/notes/:id", () => {
		it("ファイルを削除する", async () => {
			const inserted = await db
				.insert(files)
				.values({ name: "delete.md", content: "bye" })
				.returning();

			const res = await request(app).delete(`/api/notes/${inserted[0].id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDでエラーを返す", async () => {
			const res = await request(app).delete("/api/notes/9999");
			expect(res.status).toBe(404);
		});
	});
});
