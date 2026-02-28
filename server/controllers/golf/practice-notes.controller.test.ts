import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { practiceNotes } from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createPracticeNote,
	deletePracticeNote,
	getAllPracticeNotes,
	getPracticeNoteById,
	updatePracticeNote,
} from "./practice-notes.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/practice-notes", asyncHandler(getAllPracticeNotes));
app.get("/api/golf/practice-notes/:id", asyncHandler(getPracticeNoteById));
app.post("/api/golf/practice-notes", asyncHandler(createPracticeNote));
app.put("/api/golf/practice-notes/:id", asyncHandler(updatePracticeNote));
app.delete("/api/golf/practice-notes/:id", asyncHandler(deletePracticeNote));
app.use(errorHandler);

describe("golf.practice-notes.controller", () => {
	beforeEach(async () => {
		await db.delete(practiceNotes);
	});

	describe("GET /api/golf/practice-notes", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/practice-notes");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("練習日記一覧を返す", async () => {
			await db.insert(practiceNotes).values([
				{
					title: "ドライバー練習",
					content: "# 今日の練習\n- ドライバーを50球打った",
					practiced_at: "2026-02-28",
				},
				{
					title: "アイアン練習",
					content: "7番アイアンを重点的に",
					practiced_at: "2026-02-27",
				},
			]);
			const res = await request(app).get("/api/golf/practice-notes");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("練習日の降順で並んでいる", async () => {
			await db.insert(practiceNotes).values([
				{ title: "古い", content: "", practiced_at: "2026-01-01" },
				{ title: "新しい", content: "", practiced_at: "2026-02-28" },
				{ title: "中間", content: "", practiced_at: "2026-01-15" },
			]);
			const res = await request(app).get("/api/golf/practice-notes");
			expect(res.status).toBe(200);
			expect(res.body.map((n: { title: string }) => n.title)).toEqual([
				"新しい",
				"中間",
				"古い",
			]);
		});
	});

	describe("GET /api/golf/practice-notes/:id", () => {
		it("指定IDの練習日記を返す", async () => {
			const rows = await db
				.insert(practiceNotes)
				.values({
					title: "テスト",
					content: "内容",
					practiced_at: "2026-02-28",
				})
				.returning();
			const res = await request(app).get(
				`/api/golf/practice-notes/${rows[0].id}`,
			);
			expect(res.status).toBe(200);
			expect(res.body.title).toBe("テスト");
			expect(res.body.practiced_at).toBe("2026-02-28");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/golf/practice-notes/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/practice-notes/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/practice-notes", () => {
		it("新規作成できる（全フィールド）", async () => {
			const res = await request(app).post("/api/golf/practice-notes").send({
				title: "ドライバー練習",
				content: "# 今日の練習\n- 50球打った",
				practiced_at: "2026-02-28",
			});
			expect(res.status).toBe(201);
			expect(res.body.title).toBe("ドライバー練習");
			expect(res.body.practiced_at).toBe("2026-02-28");
		});

		it("新規作成できる（contentなし）", async () => {
			const res = await request(app).post("/api/golf/practice-notes").send({
				title: "タイトルのみ",
				practiced_at: "2026-02-28",
			});
			expect(res.status).toBe(201);
			expect(res.body.content).toBe("");
		});

		it("titleがない → 400", async () => {
			const res = await request(app)
				.post("/api/golf/practice-notes")
				.send({ practiced_at: "2026-02-28" });
			expect(res.status).toBe(400);
		});

		it("practiced_atがない → 400", async () => {
			const res = await request(app)
				.post("/api/golf/practice-notes")
				.send({ title: "タイトル" });
			expect(res.status).toBe(400);
		});

		it("practiced_atの形式が不正 → 400", async () => {
			const res = await request(app)
				.post("/api/golf/practice-notes")
				.send({ title: "タイトル", practiced_at: "2026/02/28" });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/practice-notes/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(practiceNotes)
				.values({
					title: "旧タイトル",
					content: "",
					practiced_at: "2026-02-01",
				})
				.returning();
			const res = await request(app)
				.put(`/api/golf/practice-notes/${rows[0].id}`)
				.send({
					title: "新タイトル",
					content: "更新内容",
					practiced_at: "2026-02-28",
				});
			expect(res.status).toBe(200);
			expect(res.body.title).toBe("新タイトル");
			expect(res.body.practiced_at).toBe("2026-02-28");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/practice-notes/999")
				.send({ title: "test", practiced_at: "2026-02-28" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/practice-notes/abc")
				.send({ title: "test", practiced_at: "2026-02-28" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/practice-notes/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(practiceNotes)
				.values({ title: "削除対象", content: "", practiced_at: "2026-02-28" })
				.returning();
			const res = await request(app).delete(
				`/api/golf/practice-notes/${rows[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/practice-notes/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/practice-notes/abc");
			expect(res.status).toBe(400);
		});
	});
});
