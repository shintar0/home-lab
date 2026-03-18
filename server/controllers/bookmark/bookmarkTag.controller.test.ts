import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	bookmarkBookmarkTags,
	bookmarks,
	bookmarkTags,
} from "../../../db/schema/bookmark.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	attachTagToBookmark,
	createBookmarkTag,
	deleteBookmarkTag,
	detachTagFromBookmark,
	getAllBookmarkTags,
	getBookmarkTagsByBookmarkId,
} from "./bookmarkTag.controller.js";

const app = express();
app.use(express.json());

// タグ全体管理（/:id より先に登録）
app.get("/api/bookmarks/tags", asyncHandler(getAllBookmarkTags));
app.post("/api/bookmarks/tags", asyncHandler(createBookmarkTag));
app.delete("/api/bookmarks/tags/:tagId", asyncHandler(deleteBookmarkTag));
// ブックマーク別タグ管理
app.get("/api/bookmarks/:id/tags", asyncHandler(getBookmarkTagsByBookmarkId));
app.post("/api/bookmarks/:id/tags", asyncHandler(attachTagToBookmark));
app.delete(
	"/api/bookmarks/:id/tags/:tagId",
	asyncHandler(detachTagFromBookmark),
);
app.use(errorHandler);

describe("bookmark.bookmarkTag.controller", () => {
	beforeEach(async () => {
		// 外部キー制約の順番に合わせて削除
		await db.delete(bookmarkBookmarkTags);
		await db.delete(bookmarkTags);
		await db.delete(bookmarks);
	});

	describe("GET /api/bookmarks/tags", () => {
		it("ブックマークに紐付いた通常タグを返す", async () => {
			const [bookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://example.com" })
				.returning();
			const [tag1, tag2] = await db
				.insert(bookmarkTags)
				.values([{ name: "tech" }, { name: "web" }])
				.returning();
			await db.insert(bookmarkBookmarkTags).values([
				{ bookmark_id: bookmark.id, tag_id: tag1.id },
				{ bookmark_id: bookmark.id, tag_id: tag2.id },
			]);
			const res = await request(app).get("/api/bookmarks/tags");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("いずれのブックマークにも紐付いていないタグは返さない", async () => {
			await db.insert(bookmarkTags).values([{ name: "孤立タグ" }]);
			const res = await request(app).get("/api/bookmarks/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("タグがない場合は空配列を返す", async () => {
			const res = await request(app).get("/api/bookmarks/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("?hidden=true で隠しブックマークのタグのみ返す", async () => {
			const [normalBookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://example.com" })
				.returning();
			const [hiddenBookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://hidden.example.com", hidden: true })
				.returning();
			const [tagNormal, tagHidden] = await db
				.insert(bookmarkTags)
				.values([{ name: "通常タグ" }, { name: "隠しタグ" }])
				.returning();
			await db.insert(bookmarkBookmarkTags).values([
				{ bookmark_id: normalBookmark.id, tag_id: tagNormal.id },
				{ bookmark_id: hiddenBookmark.id, tag_id: tagHidden.id },
			]);
			const res = await request(app).get("/api/bookmarks/tags?hidden=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("隠しタグ");
		});
	});

	describe("POST /api/bookmarks/tags", () => {
		it("タグを新規作成して201を返す", async () => {
			const res = await request(app)
				.post("/api/bookmarks/tags")
				.send({ name: "お気に入り" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("お気に入り");
			expect(res.body.id).toBeDefined();
		});

		it("名前なしで400を返す", async () => {
			const res = await request(app).post("/api/bookmarks/tags").send({});
			expect(res.status).toBe(400);
		});

		it("50文字超の名前で400を返す", async () => {
			const res = await request(app)
				.post("/api/bookmarks/tags")
				.send({ name: "a".repeat(51) });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/bookmarks/tags/:tagId", () => {
		it("タグを削除して204を返す", async () => {
			const [tag] = await db
				.insert(bookmarkTags)
				.values({ name: "削除対象" })
				.returning();
			const res = await request(app).delete(`/api/bookmarks/tags/${tag.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/bookmarks/tags/99999");
			expect(res.status).toBe(404);
		});

		it("不正なIDで400を返す", async () => {
			const res = await request(app).delete("/api/bookmarks/tags/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/bookmarks/:id/tags", () => {
		it("ブックマークに紐付いたタグを返す", async () => {
			const [bookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://example.com" })
				.returning();
			const [tag] = await db
				.insert(bookmarkTags)
				.values({ name: "テスト" })
				.returning();
			await db
				.insert(bookmarkBookmarkTags)
				.values({ bookmark_id: bookmark.id, tag_id: tag.id });
			const res = await request(app).get(`/api/bookmarks/${bookmark.id}/tags`);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("テスト");
		});

		it("タグのないブックマークは空配列を返す", async () => {
			const [bookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://example.com" })
				.returning();
			const res = await request(app).get(`/api/bookmarks/${bookmark.id}/tags`);
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("存在しないブックマークIDで404を返す", async () => {
			const res = await request(app).get("/api/bookmarks/99999/tags");
			expect(res.status).toBe(404);
		});
	});

	describe("POST /api/bookmarks/:id/tags/:tagId（attachBookmarkTag）", () => {
		it("タグを紐付けて201を返す", async () => {
			const [bookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://example.com" })
				.returning();
			const [tag] = await db
				.insert(bookmarkTags)
				.values({ name: "紐付けテスト" })
				.returning();
			const res = await request(app)
				.post(`/api/bookmarks/${bookmark.id}/tags`)
				.send({ tag_id: tag.id });
			expect(res.status).toBe(201);
		});

		it("存在しないブックマークIDで404を返す", async () => {
			const [tag] = await db
				.insert(bookmarkTags)
				.values({ name: "テスト" })
				.returning();
			const res = await request(app)
				.post("/api/bookmarks/99999/tags")
				.send({ tag_id: tag.id });
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/bookmarks/:id/tags/:tagId（detachBookmarkTag）", () => {
		it("タグを外して204を返す", async () => {
			const [bookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://example.com" })
				.returning();
			const [tag] = await db
				.insert(bookmarkTags)
				.values({ name: "外すテスト" })
				.returning();
			await db
				.insert(bookmarkBookmarkTags)
				.values({ bookmark_id: bookmark.id, tag_id: tag.id });
			const res = await request(app).delete(
				`/api/bookmarks/${bookmark.id}/tags/${tag.id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しない紐付けで404を返す", async () => {
			const [bookmark] = await db
				.insert(bookmarks)
				.values({ url: "https://example.com" })
				.returning();
			const res = await request(app).delete(
				`/api/bookmarks/${bookmark.id}/tags/99999`,
			);
			expect(res.status).toBe(404);
		});
	});
});
