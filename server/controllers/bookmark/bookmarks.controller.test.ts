import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	bookmarkBookmarkTags,
	bookmarks,
	bookmarkTags,
} from "../../../db/schema/bookmark.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createBookmark,
	deleteBookmark,
	fetchMeta,
	getAllBookmarks,
	getBookmarkById,
	updateBookmark,
} from "./bookmarks.controller.js";

// fetchUrlMeta はHTTPアクセスを伴うためモック化
vi.mock(
	"../../services/bookmark/bookmarks.service.js",
	async (importOriginal) => {
		const original =
			await importOriginal<
				typeof import("../../services/bookmark/bookmarks.service.js")
			>();
		return {
			...original,
			fetchUrlMeta: vi.fn().mockResolvedValue({
				title: "テストタイトル",
				thumbnail_url: "https://example.com/image.png",
			}),
		};
	},
);

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

// fetch-meta は /:id より先に登録
app.get("/api/bookmarks/fetch-meta", asyncHandler(fetchMeta));
app.get("/api/bookmarks", asyncHandler(getAllBookmarks));
app.get("/api/bookmarks/:id", asyncHandler(getBookmarkById));
app.post("/api/bookmarks", asyncHandler(createBookmark));
app.put("/api/bookmarks/:id", asyncHandler(updateBookmark));
app.delete("/api/bookmarks/:id", asyncHandler(deleteBookmark));
app.use(errorHandler);

/** テスト用ブックマークの基本データ */
const baseBookmark = {
	url: "https://example.com",
};

describe("bookmark.bookmarks.controller", () => {
	beforeEach(async () => {
		// 外部キー制約の順番に合わせて削除
		await db.delete(bookmarkBookmarkTags);
		await db.delete(bookmarkTags);
		await db.delete(bookmarks);
	});

	describe("GET /api/bookmarks", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/bookmarks");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("通常ブックマーク一覧を返す（hidden=falseのもののみ）", async () => {
			await db.insert(bookmarks).values([
				{ url: "https://example.com", title: "Example" },
				{ url: "https://github.com", title: "GitHub", hidden: true },
			]);
			const res = await request(app).get("/api/bookmarks");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("Example");
		});

		it("?hidden=true で隠しブックマークのみ返す", async () => {
			await db.insert(bookmarks).values([
				{ url: "https://example.com", title: "Example" },
				{ url: "https://github.com", title: "GitHub", hidden: true },
			]);
			const res = await request(app).get("/api/bookmarks?hidden=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("GitHub");
		});
	});

	describe("GET /api/bookmarks/fetch-meta", () => {
		it("urlパラメータなし → 400", async () => {
			const res = await request(app).get("/api/bookmarks/fetch-meta");
			expect(res.status).toBe(400);
		});

		it("不正なURL → 400", async () => {
			const res = await request(app).get(
				"/api/bookmarks/fetch-meta?url=not-a-url",
			);
			expect(res.status).toBe(400);
		});

		it("有効なURLでメタ情報を返す", async () => {
			const res = await request(app).get(
				"/api/bookmarks/fetch-meta?url=https://example.com",
			);
			expect(res.status).toBe(200);
			expect(res.body).toHaveProperty("title");
			expect(res.body).toHaveProperty("thumbnail_url");
		});
	});

	describe("GET /api/bookmarks/:id", () => {
		it("指定IDのブックマークを返す", async () => {
			const inserted = await db
				.insert(bookmarks)
				.values(baseBookmark)
				.returning();
			const res = await request(app).get(`/api/bookmarks/${inserted[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.url).toBe("https://example.com");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/bookmarks/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/bookmarks/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/bookmarks", () => {
		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app).post("/api/bookmarks").send(baseBookmark);
			expect(res.status).toBe(201);
			expect(res.body.url).toBe("https://example.com");
			// fetchUrlMetaのモックで返したタイトル・サムネイルがセットされる
			expect(res.body.title).toBe("テストタイトル");
			expect(res.body.thumbnail_url).toBe("https://example.com/image.png");
		});

		it("タグ付きで新規作成できる", async () => {
			// タグをDBに事先登録してIDで指定する
			const [tag] = await db
				.insert(bookmarkTags)
				.values({ name: "tech" })
				.returning();
			const res = await request(app)
				.post("/api/bookmarks")
				.send({ url: "https://example.com", tag_ids: [tag.id] });
			expect(res.status).toBe(201);
			expect(res.body.tags).toHaveLength(1);
			expect(res.body.tags[0].name).toBe("tech");
		});

		it("hidden:true で隠しブックマークとして作成できる", async () => {
			const res = await request(app)
				.post("/api/bookmarks")
				.send({ url: "https://example.com", hidden: true });
			expect(res.status).toBe(201);
			expect(res.body.hidden).toBe(true);
		});

		it("title hint を渡した場合はサーバー取得より優先される", async () => {
			const res = await request(app).post("/api/bookmarks").send({
				url: "https://example.com",
				title: "クライアント提供タイトル",
			});
			expect(res.status).toBe(201);
			// body.title がサーバー側の fetchUrlMeta 結果より優先される
			expect(res.body.title).toBe("クライアント提供タイトル");
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.post("/api/bookmarks")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});

		it("不正なURL → 400", async () => {
			const res = await request(app)
				.post("/api/bookmarks")
				.send({ url: "not-a-url" });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/bookmarks/:id", () => {
		it("更新できる（タイトル・タグ編集可）", async () => {
			// タグをDBに事先登録してIDで指定する
			const [tag] = await db
				.insert(bookmarkTags)
				.values({ name: "updated" })
				.returning();
			const inserted = await db
				.insert(bookmarks)
				.values({ url: "https://example.com", title: "旧タイトル" })
				.returning();
			const res = await request(app)
				.put(`/api/bookmarks/${inserted[0].id}`)
				.send({
					url: "https://example.com",
					title: "新タイトル",
					tag_ids: [tag.id],
				});
			expect(res.status).toBe(200);
			expect(res.body.title).toBe("新タイトル");
			expect(res.body.tags).toHaveLength(1);
			expect(res.body.tags[0].name).toBe("updated");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/bookmarks/9999")
				.send({ url: "https://example.com" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/bookmarks/abc")
				.send({ url: "https://example.com" });
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/bookmarks/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/bookmarks/:id", () => {
		it("削除できる", async () => {
			const inserted = await db
				.insert(bookmarks)
				.values(baseBookmark)
				.returning();
			const res = await request(app).delete(`/api/bookmarks/${inserted[0].id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/bookmarks/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/bookmarks/abc");
			expect(res.status).toBe(400);
		});
	});
});
