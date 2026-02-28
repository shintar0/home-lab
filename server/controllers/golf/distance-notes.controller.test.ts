import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { distanceNotes } from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createDistanceNote,
	deleteDistanceNote,
	getAllDistanceNotes,
	getDistanceNoteById,
	updateDistanceNote,
} from "./distance-notes.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/distance-notes", asyncHandler(getAllDistanceNotes));
app.get("/api/golf/distance-notes/:id", asyncHandler(getDistanceNoteById));
app.post("/api/golf/distance-notes", asyncHandler(createDistanceNote));
app.put("/api/golf/distance-notes/:id", asyncHandler(updateDistanceNote));
app.delete("/api/golf/distance-notes/:id", asyncHandler(deleteDistanceNote));
app.use(errorHandler);

describe("golf.distance-notes.controller", () => {
	beforeEach(async () => {
		await db.delete(distanceNotes);
	});

	describe("GET /api/golf/distance-notes", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/distance-notes");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("距離メモ一覧を返す", async () => {
			await db.insert(distanceNotes).values([
				{
					title: "58°フルショット",
					yards: 70,
					content: "フルショット70ヤード",
				},
				{
					title: "9アイアンショートスイング",
					yards: 40,
					content: "腰までの高さで40ヤード",
				},
			]);
			const res = await request(app).get("/api/golf/distance-notes");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("作成日の降順で並んでいる", async () => {
			await db
				.insert(distanceNotes)
				.values([{ title: "古いメモ", yards: 100, content: "" }]);
			// 少し間隔をあけて2件目を挿入
			await new Promise((r) => setTimeout(r, 10));
			await db
				.insert(distanceNotes)
				.values([{ title: "新しいメモ", yards: 120, content: "" }]);
			const res = await request(app).get("/api/golf/distance-notes");
			expect(res.status).toBe(200);
			expect(res.body.map((n: { title: string }) => n.title)).toEqual([
				"新しいメモ",
				"古いメモ",
			]);
		});

		it("yardsがnullのメモも登録・取得できる", async () => {
			await db
				.insert(distanceNotes)
				.values([
					{ title: "左足上がり注意", yards: null, content: "1番手上げる" },
				]);
			const res = await request(app).get("/api/golf/distance-notes");
			expect(res.status).toBe(200);
			expect(res.body[0].yards).toBeNull();
		});

		describe("?q= キーワード検索", () => {
			beforeEach(async () => {
				await db.insert(distanceNotes).values([
					{
						title: "58°フルショット",
						yards: 70,
						content: "フルショット70ヤード",
					},
					{
						title: "冬場の補正",
						yards: null,
						content: "-10Y補正が必要",
					},
					{
						title: "左足上がり",
						yards: null,
						content: "球が上がりやすい、1番手挙げる",
					},
				]);
			});

			it("タイトルでキーワード検索できる", async () => {
				const res = await request(app).get("/api/golf/distance-notes?q=58°");
				expect(res.status).toBe(200);
				expect(res.body.length).toBe(1);
				expect(res.body[0].title).toBe("58°フルショット");
			});

			it("本文でキーワード検索できる", async () => {
				const res = await request(app).get("/api/golf/distance-notes?q=-10Y");
				expect(res.status).toBe(200);
				expect(res.body.length).toBe(1);
				expect(res.body[0].title).toBe("冬場の補正");
			});

			it("大文字・小文字を区別しない", async () => {
				const res = await request(app).get(
					"/api/golf/distance-notes?q=fullshot",
				);
				expect(res.status).toBe(200);
				// マッチしない場合は空配列（大文字小文字は区別しないが日本語メモ）
				// 英語コンテンツを追加して確認
				await db
					.insert(distanceNotes)
					.values([
						{ title: "FullShot test", yards: 100, content: "test content" },
					]);
				const res2 = await request(app).get(
					"/api/golf/distance-notes?q=fullshot",
				);
				expect(
					res2.body.some((n: { title: string }) => n.title === "FullShot test"),
				).toBe(true);
			});

			it("ヒットしない場合は空配列を返す", async () => {
				const res = await request(app).get(
					"/api/golf/distance-notes?q=存在しないキーワード",
				);
				expect(res.status).toBe(200);
				expect(res.body).toEqual([]);
			});
		});
	});

	describe("GET /api/golf/distance-notes/:id", () => {
		it("指定IDの距離メモを返す", async () => {
			const rows = await db
				.insert(distanceNotes)
				.values({ title: "テストメモ", yards: 80, content: "詳細" })
				.returning();
			const res = await request(app).get(
				`/api/golf/distance-notes/${rows[0].id}`,
			);
			expect(res.status).toBe(200);
			expect(res.body.title).toBe("テストメモ");
			expect(res.body.yards).toBe(80);
		});

		it("存在しないIDは404を返す", async () => {
			const res = await request(app).get("/api/golf/distance-notes/99999");
			expect(res.status).toBe(404);
		});

		it("不正なIDは400を返す", async () => {
			const res = await request(app).get("/api/golf/distance-notes/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/distance-notes", () => {
		it("距離メモを新規作成できる（yards指定あり）", async () => {
			const res = await request(app)
				.post("/api/golf/distance-notes")
				.send({ title: "9I フルショット", yards: 110, content: "" });
			expect(res.status).toBe(201);
			expect(res.body.title).toBe("9I フルショット");
			expect(res.body.yards).toBe(110);
		});

		it("距離メモを新規作成できる（yardsなし）", async () => {
			const res = await request(app).post("/api/golf/distance-notes").send({
				title: "冬場の補正",
				content: "-10Y補正",
			});
			expect(res.status).toBe(201);
			expect(res.body.yards).toBeNull();
		});

		it("contentを省略しても作成できる", async () => {
			const res = await request(app)
				.post("/api/golf/distance-notes")
				.send({ title: "7I フルショット", yards: 130 });
			expect(res.status).toBe(201);
			expect(res.body.content).toBe("");
		});

		it("titleなしは400を返す", async () => {
			const res = await request(app)
				.post("/api/golf/distance-notes")
				.send({ yards: 100 });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/distance-notes/:id", () => {
		it("指定IDの距離メモを更新できる", async () => {
			const rows = await db
				.insert(distanceNotes)
				.values({ title: "旧タイトル", yards: 70, content: "" })
				.returning();
			const res = await request(app)
				.put(`/api/golf/distance-notes/${rows[0].id}`)
				.send({ title: "新タイトル", yards: 75, content: "更新後の内容" });
			expect(res.status).toBe(200);
			expect(res.body.title).toBe("新タイトル");
			expect(res.body.yards).toBe(75);
		});

		it("存在しないIDは404を返す", async () => {
			const res = await request(app)
				.put("/api/golf/distance-notes/99999")
				.send({ title: "更新", yards: 100, content: "" });
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/golf/distance-notes/:id", () => {
		it("指定IDの距離メモを削除できる", async () => {
			const rows = await db
				.insert(distanceNotes)
				.values({ title: "削除対象", yards: 50, content: "" })
				.returning();
			const res = await request(app).delete(
				`/api/golf/distance-notes/${rows[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないIDは404を返す", async () => {
			const res = await request(app).delete("/api/golf/distance-notes/99999");
			expect(res.status).toBe(404);
		});
	});
});
