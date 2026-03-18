import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { mangaMangaTags, mangas, mangaTags } from "../../../db/schema/manga.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	attachTagToManga,
	createMangaTag,
	deleteMangaTag,
	detachTagFromManga,
	getAllMangaTags,
	getMangaTagsByMangaId,
} from "./mangaTag.controller.js";

const app = express();
app.use(express.json());

// タグ全体管理
app.get("/api/manga/tags", asyncHandler(getAllMangaTags));
app.post("/api/manga/tags", asyncHandler(createMangaTag));
app.delete("/api/manga/tags/:tagId", asyncHandler(deleteMangaTag));
// 漫画別タグ管理
app.get("/api/manga/:id/tags", asyncHandler(getMangaTagsByMangaId));
app.post("/api/manga/:id/tags", asyncHandler(attachTagToManga));
app.delete("/api/manga/:id/tags/:tagId", asyncHandler(detachTagFromManga));
app.use(errorHandler);

describe("manga.mangaTag.controller", () => {
	beforeEach(async () => {
		// 外部キー制約の順番に合わせて削除
		await db.delete(mangaMangaTags);
		await db.delete(mangaTags);
		await db.delete(mangas);
	});

	describe("GET /api/manga/tags", () => {
		it("漫画に紐付いた通常タグを返す", async () => {
			// 通常漫画を挿入してタグを関連付ける
			const [manga] = await db
				.insert(mangas)
				.values({ title: "テスト漫画", r2_prefix: "prefix/1", page_count: 1 })
				.returning();
			const [tag1, tag2] = await db
				.insert(mangaTags)
				.values([{ name: "少年" }, { name: "青年" }])
				.returning();
			await db.insert(mangaMangaTags).values([
				{ manga_id: manga.id, tag_id: tag1.id },
				{ manga_id: manga.id, tag_id: tag2.id },
			]);
			const res = await request(app).get("/api/manga/tags");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("いずれの漫画にも紐付いていないタグは返さない", async () => {
			// 孤立したタグだけ挿入（漫画への関連なし）
			await db.insert(mangaTags).values([{ name: "孤立タグ" }]);
			const res = await request(app).get("/api/manga/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("タグがない場合は空配列を返す", async () => {
			const res = await request(app).get("/api/manga/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("?hidden=true で隠し漫画のタグのみ返す", async () => {
			const [normalManga] = await db
				.insert(mangas)
				.values({ title: "通常漫画", r2_prefix: "prefix/n", page_count: 1 })
				.returning();
			const [hiddenManga] = await db
				.insert(mangas)
				.values({
					title: "隠し漫画",
					r2_prefix: "prefix/h",
					page_count: 1,
					hidden: true,
				})
				.returning();
			const [tagNormal, tagHidden] = await db
				.insert(mangaTags)
				.values([{ name: "通常タグ" }, { name: "隠しタグ" }])
				.returning();
			await db.insert(mangaMangaTags).values([
				{ manga_id: normalManga.id, tag_id: tagNormal.id },
				{ manga_id: hiddenManga.id, tag_id: tagHidden.id },
			]);
			const res = await request(app).get("/api/manga/tags?hidden=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("隠しタグ");
		});
	});

	describe("POST /api/manga/tags", () => {
		it("タグを新規作成して201を返す", async () => {
			const res = await request(app)
				.post("/api/manga/tags")
				.send({ name: "ラブコメ" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("ラブコメ");
			expect(res.body.id).toBeDefined();
		});

		it("名前なしで400を返す", async () => {
			const res = await request(app).post("/api/manga/tags").send({});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/manga/tags/:tagId", () => {
		it("タグを削除して204を返す", async () => {
			const [tag] = await db
				.insert(mangaTags)
				.values({ name: "削除対象" })
				.returning();
			const res = await request(app).delete(`/api/manga/tags/${tag.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/manga/tags/99999");
			expect(res.status).toBe(404);
		});
	});

	describe("GET /api/manga/:id/tags", () => {
		it("漫画のタグ一覧を返す", async () => {
			const [manga] = await db
				.insert(mangas)
				.values({ title: "漫画A", r2_prefix: "manga/a/", page_count: 1 })
				.returning();
			const [tag] = await db
				.insert(mangaTags)
				.values({ name: "ホラー" })
				.returning();
			await db
				.insert(mangaMangaTags)
				.values({ manga_id: manga.id, tag_id: tag.id });

			const res = await request(app).get(`/api/manga/${manga.id}/tags`);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("ホラー");
		});
	});

	describe("POST /api/manga/:id/tags", () => {
		it("漫画にタグを付けて201を返す", async () => {
			const [manga] = await db
				.insert(mangas)
				.values({ title: "漫画B", r2_prefix: "manga/b/", page_count: 2 })
				.returning();
			const [tag] = await db
				.insert(mangaTags)
				.values({ name: "SF" })
				.returning();

			const res = await request(app)
				.post(`/api/manga/${manga.id}/tags`)
				.send({ tag_id: tag.id });
			expect(res.status).toBe(201);
			expect(res.body.manga_id).toBe(manga.id);
			expect(res.body.tag_id).toBe(tag.id);
		});

		it("同じタグを二重付けしても201を返す", async () => {
			const [manga] = await db
				.insert(mangas)
				.values({ title: "漫画C", r2_prefix: "manga/c/", page_count: 1 })
				.returning();
			const [tag] = await db
				.insert(mangaTags)
				.values({ name: "ファンタジー" })
				.returning();
			await db
				.insert(mangaMangaTags)
				.values({ manga_id: manga.id, tag_id: tag.id });

			const res = await request(app)
				.post(`/api/manga/${manga.id}/tags`)
				.send({ tag_id: tag.id });
			// 冪等に処理されること
			expect(res.status).toBe(201);
		});

		it("tag_id未指定で400を返す", async () => {
			const [manga] = await db
				.insert(mangas)
				.values({ title: "漫画D", r2_prefix: "manga/d/", page_count: 1 })
				.returning();
			const res = await request(app)
				.post(`/api/manga/${manga.id}/tags`)
				.send({});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/manga/:id/tags/:tagId", () => {
		it("漫画からタグを外して204を返す", async () => {
			const [manga] = await db
				.insert(mangas)
				.values({ title: "漫画E", r2_prefix: "manga/e/", page_count: 1 })
				.returning();
			const [tag] = await db
				.insert(mangaTags)
				.values({ name: "アクション" })
				.returning();
			await db
				.insert(mangaMangaTags)
				.values({ manga_id: manga.id, tag_id: tag.id });

			const res = await request(app).delete(
				`/api/manga/${manga.id}/tags/${tag.id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しない紐付けで404を返す", async () => {
			const [manga] = await db
				.insert(mangas)
				.values({ title: "漫画F", r2_prefix: "manga/f/", page_count: 1 })
				.returning();
			const res = await request(app).delete(
				`/api/manga/${manga.id}/tags/99999`,
			);
			expect(res.status).toBe(404);
		});
	});
});
