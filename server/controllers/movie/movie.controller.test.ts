import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { movieMovieTags, movies, movieTags } from "../../../db/schema/movie.js";
import { db } from "../../db.js";
import * as r2 from "../../lib/r2.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createMovie,
	deleteMovie,
	getAllMovies,
	getMovieById,
	presignMovieUpload,
	updateMovie,
} from "./movie.controller.js";

// R2署名付きURL生成はインフラ依存のためモック化
vi.mock("../../lib/r2.js", () => ({
	getPresignedUrl: vi.fn((key: string) =>
		Promise.resolve(`https://mock-r2.example.com/${key}`),
	),
	getPutPresignedUrl: vi.fn((key: string) =>
		Promise.resolve(`https://mock-r2.example.com/put/${key}`),
	),
	deleteObject: vi.fn(() => Promise.resolve()),
}));

const app = express();
app.use(express.json());

app.get("/api/movie", asyncHandler(getAllMovies));
app.get("/api/movie/:id", asyncHandler(getMovieById));
app.post("/api/movie", asyncHandler(createMovie));
app.post("/api/movie/presign", asyncHandler(presignMovieUpload));
app.put("/api/movie/:id", asyncHandler(updateMovie));
app.delete("/api/movie/:id", asyncHandler(deleteMovie));
app.use(errorHandler);

/** テスト用動画の基本データ */
const baseMovie = {
	title: "テスト動画",
	r2_key: "movie/test.mp4",
	duration_sec: 120,
};

describe("movie.movie.controller", () => {
	beforeEach(async () => {
		await db.delete(movieMovieTags);
		await db.delete(movieTags);
		await db.delete(movies);
	});

	describe("GET /api/movie", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/movie");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("動画一覧を返す（通常のみ）", async () => {
			await db.insert(movies).values([
				{ title: "動画A", r2_key: "movie/a.mp4" },
				{ title: "動画B", r2_key: "movie/b.mp4", duration_sec: 60 },
				{ title: "隠し動画", r2_key: "movie/h.mp4", hidden: true },
				{ title: "TOP SECRET動画", r2_key: "movie/s.mp4", super_secret: true },
			]);
			const res = await request(app).get("/api/movie");
			expect(res.status).toBe(200);
			// hidden=falseかつsuper_secret=falseのものだけ返ること
			expect(res.body.length).toBe(2);
			expect(res.body[0].title).toBe("動画A");
			// tagsフィールドが含まれること
			expect(res.body[0].tags).toEqual([]);
		});

		it("hidden=true のとき隠し動画のみ返す", async () => {
			await db.insert(movies).values([
				{ title: "動画A", r2_key: "movie/a.mp4" },
				{ title: "隠し動画", r2_key: "movie/h.mp4", hidden: true },
			]);
			const res = await request(app).get("/api/movie?hidden=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("隠し動画");
		});

		it("super_secret=true のときTOP SECRET動画のみ返す", async () => {
			await db.insert(movies).values([
				{ title: "動画A", r2_key: "movie/a.mp4" },
				{ title: "TOP SECRET動画", r2_key: "movie/s.mp4", super_secret: true },
			]);
			const res = await request(app).get("/api/movie?super_secret=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("TOP SECRET動画");
		});

		it("tag_idでフィルタリングした場合は当該タグの動画のみ返す", async () => {
			const inserted = await db
				.insert(movies)
				.values([
					{ title: "動画A", r2_key: "movie/a.mp4" },
					{ title: "動画B", r2_key: "movie/b.mp4" },
				])
				.returning();
			const [tag] = await db
				.insert(movieTags)
				.values({ name: "タグX" })
				.returning();
			// 動画Aにタグを付ける
			await db
				.insert(movieMovieTags)
				.values({ movie_id: inserted[0].id, tag_id: tag.id });

			const res = await request(app).get(`/api/movie?tag_id=${tag.id}`);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].title).toBe("動画A");
			expect(res.body[0].tags.length).toBe(1);
			expect(res.body[0].tags[0].name).toBe("タグX");
		});
	});

	describe("GET /api/movie/:id", () => {
		it("指定IDの動画詳細とplay_urlを返す", async () => {
			const [movie] = await db.insert(movies).values(baseMovie).returning();
			const res = await request(app).get(`/api/movie/${movie.id}`);
			expect(res.status).toBe(200);
			expect(res.body.title).toBe(baseMovie.title);
			// 署名付きURLが含まれること
			expect(res.body.play_url).toContain("mock-r2.example.com");
			expect(res.body.play_url).toContain(baseMovie.r2_key);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).get("/api/movie/99999");
			expect(res.status).toBe(404);
		});

		it("無効なIDで400を返す", async () => {
			const res = await request(app).get("/api/movie/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/movie", () => {
		it("動画を新規作成して201を返す", async () => {
			const res = await request(app).post("/api/movie").send(baseMovie);
			expect(res.status).toBe(201);
			expect(res.body.title).toBe(baseMovie.title);
			expect(res.body.r2_key).toBe(baseMovie.r2_key);
			expect(res.body.duration_sec).toBe(baseMovie.duration_sec);
			expect(res.body.id).toBeDefined();
			expect(res.body.tags).toEqual([]);
		});

		it("tag_idsを指定すると作成された動画にタグが含まれる", async () => {
			const [tag] = await db
				.insert(movieTags)
				.values({ name: "アクション" })
				.returning();
			const res = await request(app)
				.post("/api/movie")
				.send({ ...baseMovie, tag_ids: [tag.id] });
			expect(res.status).toBe(201);
			expect(res.body.tags).toHaveLength(1);
			expect(res.body.tags[0].id).toBe(tag.id);
			expect(res.body.tags[0].name).toBe("アクション");
		});

		it("必須フィールド欠如で400を返す", async () => {
			const res = await request(app)
				.post("/api/movie")
				.send({ title: "タイトルのみ" });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/movie/:id", () => {
		it("動画を更新して返す", async () => {
			const [movie] = await db.insert(movies).values(baseMovie).returning();
			const res = await request(app)
				.put(`/api/movie/${movie.id}`)
				.send({ title: "更新後タイトル" });
			expect(res.status).toBe(200);
			expect(res.body.title).toBe("更新後タイトル");
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app)
				.put("/api/movie/99999")
				.send({ title: "更新" });
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/movie/:id", () => {
		it("動画を削除して204を返す", async () => {
			const [movie] = await db.insert(movies).values(baseMovie).returning();
			const res = await request(app).delete(`/api/movie/${movie.id}`);
			expect(res.status).toBe(204);
		});

		it("削除時にR2のファイルも削除する", async () => {
			const [movie] = await db.insert(movies).values(baseMovie).returning();
			vi.clearAllMocks();
			await request(app).delete(`/api/movie/${movie.id}`);
			expect(r2.deleteObject).toHaveBeenCalledWith(
				baseMovie.r2_key,
				process.env.R2_MEDIA_BUCKET,
			);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/movie/99999");
			expect(res.status).toBe(404);
		});
	});

	describe("POST /api/movie/presign", () => {
		it("署名付きPUT URLを返す", async () => {
			const res = await request(app)
				.post("/api/movie/presign")
				.send({ r2_key: "movie/test-uuid.mp4" });
			expect(res.status).toBe(200);
			expect(res.body.url).toContain("mock-r2.example.com");
		});

		it("r2_key未指定で400を返す", async () => {
			const res = await request(app).post("/api/movie/presign").send({});
			expect(res.status).toBe(400);
		});
	});
});
