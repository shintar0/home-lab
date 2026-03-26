import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	mangaAuthors,
	mangaBooks,
	mangaCircles,
	mangaMangaTags,
	mangas,
	mangaTags,
} from "../../../db/schema/manga.js";
import { db } from "../../db.js";
import * as r2 from "../../lib/r2.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createManga,
	deleteManga,
	getAllMangas,
	getMangaById,
	presignMangaUpload,
	updateManga,
} from "./manga.controller.js";

// R2署名付きURL生成はインフラ依存のためモック化
vi.mock("../../lib/r2.js", () => ({
	getPresignedUrl: vi.fn((key: string) =>
		Promise.resolve(`https://mock-r2.example.com/${key}`),
	),
	getPutPresignedUrl: vi.fn((key: string) =>
		Promise.resolve(`https://mock-r2.example.com/put/${key}`),
	),
	deleteObjects: vi.fn(() => Promise.resolve()),
}));

const app = express();
app.use(express.json());

app.get("/api/manga", asyncHandler(getAllMangas));
app.get("/api/manga/:id", asyncHandler(getMangaById));
app.post("/api/manga", asyncHandler(createManga));
app.post("/api/manga/presign", asyncHandler(presignMangaUpload));
app.put("/api/manga/:id", asyncHandler(updateManga));
app.delete("/api/manga/:id", asyncHandler(deleteManga));
app.use(errorHandler);

/** テスト用漫画の基本データ */
const baseManga = {
	title: "テスト漫画",
	r2_prefix: "manga/test/",
	page_count: 3,
};

describe("manga.manga.controller", () => {
	beforeEach(async () => {
		await db.delete(mangaMangaTags);
		await db.delete(mangaTags);
		await db.delete(mangas);
		await db.delete(mangaBooks);
		await db.delete(mangaAuthors);
		await db.delete(mangaCircles);
	});

	describe("GET /api/manga", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/manga");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("漫画一覧を返す（通常のみ）", async () => {
			await db.insert(mangas).values([
				{ title: "漫画A", r2_prefix: "manga/a/", page_count: 5 },
				{ title: "漫画B", r2_prefix: "manga/b/", page_count: 10 },
				{
					title: "隠し漫画",
					r2_prefix: "manga/h/",
					page_count: 3,
					hidden: true,
				},
				{
					title: "TOP SECRET漫画",
					r2_prefix: "manga/s/",
					page_count: 3,
					super_secret: true,
				},
			]);
			const res = await request(app).get("/api/manga");
			expect(res.status).toBe(200);
			// hidden=falseかつsuper_secret=falseのものだけ返ること
			expect(res.body.length).toBe(2);
			expect(res.body[0].title).toBe("漫画A");
			// tagsフィールドが含まれること
			expect(res.body[0].tags).toEqual([]);
		});

		it("hidden=true のとき隠し漫画のみ返す", async () => {
			await db.insert(mangas).values([
				{ title: "漫画A", r2_prefix: "manga/a/", page_count: 5 },
				{
					title: "隠し漫画",
					r2_prefix: "manga/h/",
					page_count: 3,
					hidden: true,
				},
			]);
			const res = await request(app).get("/api/manga?hidden=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("隠し漫画");
		});

		it("super_secret=true のときTOP SECRET漫画のみ返す", async () => {
			await db.insert(mangas).values([
				{ title: "漫画A", r2_prefix: "manga/a/", page_count: 5 },
				{
					title: "TOP SECRET漫画",
					r2_prefix: "manga/s/",
					page_count: 3,
					super_secret: true,
				},
			]);
			const res = await request(app).get("/api/manga?super_secret=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("TOP SECRET漫画");
		});

		it("tag_idでフィルタリングした場合は当該タグの漫画のみ返す", async () => {
			const inserted = await db
				.insert(mangas)
				.values([
					{ title: "漫画A", r2_prefix: "manga/a/", page_count: 1 },
					{ title: "漫画B", r2_prefix: "manga/b/", page_count: 1 },
				])
				.returning();
			const [tag] = await db
				.insert(mangaTags)
				.values({ name: "タグY" })
				.returning();
			// 漫画Aにタグを付ける
			await db
				.insert(mangaMangaTags)
				.values({ manga_id: inserted[0].id, tag_id: tag.id });

			const res = await request(app).get(`/api/manga?tag_id=${tag.id}`);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("漫画A");
			expect(res.body[0].tags.length).toBe(1);
			expect(res.body[0].tags[0].name).toBe("タグY");
		});
	});

	describe("GET /api/manga/:id", () => {
		it("指定IDの漫画詳細とpage_urlsを返す", async () => {
			const [manga] = await db.insert(mangas).values(baseManga).returning();
			const res = await request(app).get(`/api/manga/${manga.id}`);
			expect(res.status).toBe(200);
			expect(res.body.title).toBe(baseManga.title);
			// page_countの数だけURLが返ること
			expect(res.body.page_urls).toHaveLength(baseManga.page_count);
			// モックURLが正しく生成されていること
			expect(res.body.page_urls[0]).toContain("mock-r2.example.com");
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).get("/api/manga/99999");
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).get("/api/manga/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/manga", () => {
		it("漫画を新規作成して201を返す", async () => {
			const res = await request(app).post("/api/manga").send(baseManga);
			expect(res.status).toBe(201);
			expect(res.body.title).toBe(baseManga.title);
			expect(res.body.page_count).toBe(baseManga.page_count);
			expect(res.body.id).toBeDefined();
			expect(res.body.tags).toEqual([]);
		});

		it("tag_idsを指定すると作成された漫画にタグが含まれる", async () => {
			const [tag] = await db
				.insert(mangaTags)
				.values({ name: "アクション" })
				.returning();
			const res = await request(app)
				.post("/api/manga")
				.send({ ...baseManga, tag_ids: [tag.id] });
			expect(res.status).toBe(201);
			expect(res.body.tags).toHaveLength(1);
			expect(res.body.tags[0].id).toBe(tag.id);
			expect(res.body.tags[0].name).toBe("アクション");
		});

		it("author_id/circle_id/book_idを指定すると紐づいて作成される", async () => {
			const [author] = await db
				.insert(mangaAuthors)
				.values({ name: "テスト作者" })
				.returning();
			const [circle] = await db
				.insert(mangaCircles)
				.values({ name: "テストサークル" })
				.returning();
			const [book] = await db
				.insert(mangaBooks)
				.values({ name: "テスト単行本" })
				.returning();
			const res = await request(app)
				.post("/api/manga")
				.send({
					...baseManga,
					author_id: author.id,
					circle_id: circle.id,
					book_id: book.id,
				});
			expect(res.status).toBe(201);
			expect(res.body.author_id).toBe(author.id);
			expect(res.body.circle_id).toBe(circle.id);
			expect(res.body.book_id).toBe(book.id);
		});

		it("必須フィールド欠如で400を返す", async () => {
			const res = await request(app)
				.post("/api/manga")
				.send({ title: "タイトルのみ" });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/manga/:id", () => {
		it("漫画を更新して返す", async () => {
			const [manga] = await db.insert(mangas).values(baseManga).returning();
			const res = await request(app)
				.put(`/api/manga/${manga.id}`)
				.send({ title: "更新後タイトル" });
			expect(res.status).toBe(200);
			expect(res.body.title).toBe("更新後タイトル");
		});

		it("author_id/circle_id/book_idを更新できる", async () => {
			const [author] = await db
				.insert(mangaAuthors)
				.values({ name: "更新用作者" })
				.returning();
			const [manga] = await db.insert(mangas).values(baseManga).returning();
			const res = await request(app)
				.put(`/api/manga/${manga.id}`)
				.send({ author_id: author.id });
			expect(res.status).toBe(200);
			expect(res.body.author_id).toBe(author.id);
		});

		it("author_id=nullで紐づけを解除できる", async () => {
			const [author] = await db
				.insert(mangaAuthors)
				.values({ name: "解除用作者" })
				.returning();
			const [manga] = await db
				.insert(mangas)
				.values({ ...baseManga, author_id: author.id })
				.returning();
			const res = await request(app)
				.put(`/api/manga/${manga.id}`)
				.send({ author_id: null });
			expect(res.status).toBe(200);
			expect(res.body.author_id).toBeNull();
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app)
				.put("/api/manga/99999")
				.send({ title: "更新" });
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/manga/:id", () => {
		it("漫画を削除して204を返す", async () => {
			const [manga] = await db.insert(mangas).values(baseManga).returning();
			const res = await request(app).delete(`/api/manga/${manga.id}`);
			expect(res.status).toBe(204);
		});

		it("削除時にR2の全ページファイルも削除する", async () => {
			const [manga] = await db.insert(mangas).values(baseManga).returning();
			vi.clearAllMocks();
			await request(app).delete(`/api/manga/${manga.id}`);
			expect(r2.deleteObjects).toHaveBeenCalledWith(
				[
					`${baseManga.r2_prefix}001.jpg`,
					`${baseManga.r2_prefix}002.jpg`,
					`${baseManga.r2_prefix}003.jpg`,
				],
				process.env.R2_MEDIA_BUCKET,
			);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/manga/99999");
			expect(res.status).toBe(404);
		});
	});

	describe("POST /api/manga/presign", () => {
		it("指定ページ数分の署名付きPUT URLを返す", async () => {
			const res = await request(app)
				.post("/api/manga/presign")
				.send({ r2_prefix: "manga/test-uuid/", page_count: 3 });
			expect(res.status).toBe(200);
			expect(res.body.urls).toHaveLength(3);
			expect(res.body.urls[0]).toContain("mock-r2.example.com");
		});

		it("page_count未指定で400を返す", async () => {
			const res = await request(app)
				.post("/api/manga/presign")
				.send({ r2_prefix: "manga/test-uuid/" });
			expect(res.status).toBe(400);
		});
	});
});
