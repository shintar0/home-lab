import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { bookmarks } from "../../../db/schema/bookmark.js";
import { mailBlacklist } from "../../../db/schema/mail.js";
import { mangas } from "../../../db/schema/manga.js";
import { movies } from "../../../db/schema/movie.js";
import { files as noteFiles } from "../../../db/schema/note.js";
import { entries as passwordEntries } from "../../../db/schema/password.js";
import { spots } from "../../../db/schema/spot.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import { getHomeCounts } from "./home-counts.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/home/counts", asyncHandler(getHomeCounts));
app.use(errorHandler);

describe("home.home-counts.controller", () => {
	beforeEach(async () => {
		// 各テーブルを初期化
		await Promise.all([
			db.delete(bookmarks),
			db.delete(mangas),
			db.delete(movies),
			db.delete(noteFiles),
			db.delete(passwordEntries),
			db.delete(spots),
		]);
	});

	describe("GET /api/home/counts", () => {
		it("全件0の状態で件数が全て0になる", async () => {
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body).toEqual({
				bookmark: 0,
				mailBlacklist: 0,
				manga: 0,
				movie: 0,
				password: 0,
				note: 0,
				spot: 0,
			});
		});

		it("通常ブックマークのみカウントされる（hidden=trueは除外）", async () => {
			await db
				.insert(bookmarks)
				.values([
					{ url: "https://example.com" },
					{ url: "https://hidden.com", hidden: true },
				]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.bookmark).toBe(1);
		});

		it("メール通知ブラックリストは全件カウントされる", async () => {
			await db
				.insert(mailBlacklist)
				.values([{ email: "test@example.com" }, { email: "example@test.com" }]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.mailBlacklist).toBe(2);
		});

		it("通常漫画のみカウントされる（hidden・super_secretは除外）", async () => {
			await db.insert(mangas).values([
				{ title: "通常漫画", r2_prefix: "manga/1/", page_count: 10 },
				{
					title: "隠し漫画",
					r2_prefix: "manga/2/",
					page_count: 10,
					hidden: true,
				},
				{
					title: "シークレット漫画",
					r2_prefix: "manga/3/",
					page_count: 10,
					super_secret: true,
				},
			]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.manga).toBe(1);
		});

		it("通常動画のみカウントされる（hidden・super_secretは除外）", async () => {
			await db.insert(movies).values([
				{ title: "通常動画", r2_key: "movie/1.mp4" },
				{
					title: "隠し動画",
					r2_key: "movie/2.mp4",
					hidden: true,
				},
				{
					title: "シークレット動画",
					r2_key: "movie/3.mp4",
					super_secret: true,
				},
			]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.movie).toBe(1);
		});

		it("パスワードは全件カウントされる", async () => {
			await db.insert(passwordEntries).values([
				{ service_name: "Google", login_type: "id_pw" },
				{ service_name: "GitHub", login_type: "social" },
			]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.password).toBe(2);
		});

		it("ノートは全件カウントされる", async () => {
			await db.insert(noteFiles).values([
				{ name: "メモ1", content: "" },
				{ name: "メモ2", content: "内容あり" },
			]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.note).toBe(2);
		});

		it("スポットは全件カウントされる", async () => {
			await db.insert(spots).values([
				{ name: "カフェA", genre: "restaurant" },
				{ name: "ショップB", genre: "shopping" },
				{ name: "公園C", genre: "leisure" },
			]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.spot).toBe(3);
		});

		it("複数機能に登録があるとき全て正しくカウントされる", async () => {
			await Promise.all([
				db
					.insert(bookmarks)
					.values([
						{ url: "https://a.com" },
						{ url: "https://b.com" },
						{ url: "https://c.com", hidden: true },
					]),
				db.insert(noteFiles).values([{ name: "ノート", content: "" }]),
				db
					.insert(passwordEntries)
					.values([{ service_name: "ServiceA", login_type: "id_pw" }]),
			]);
			const res = await request(app).get("/api/home/counts");
			expect(res.status).toBe(200);
			expect(res.body.bookmark).toBe(2);
			expect(res.body.note).toBe(1);
			expect(res.body.password).toBe(1);
			expect(res.body.manga).toBe(0);
			expect(res.body.movie).toBe(0);
			expect(res.body.spot).toBe(0);
		});
	});
});
