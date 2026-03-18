import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { movieMovieTags, movies, movieTags } from "../../../db/schema/movie.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	attachTagToMovie,
	createMovieTag,
	deleteMovieTag,
	detachTagFromMovie,
	getAllMovieTags,
	getMovieTagsByMovieId,
} from "./movieTag.controller.js";

const app = express();
app.use(express.json());

// タグ全体管理
app.get("/api/movie/tags", asyncHandler(getAllMovieTags));
app.post("/api/movie/tags", asyncHandler(createMovieTag));
app.delete("/api/movie/tags/:tagId", asyncHandler(deleteMovieTag));
// 動画別タグ管理
app.get("/api/movie/:id/tags", asyncHandler(getMovieTagsByMovieId));
app.post("/api/movie/:id/tags", asyncHandler(attachTagToMovie));
app.delete("/api/movie/:id/tags/:tagId", asyncHandler(detachTagFromMovie));
app.use(errorHandler);

describe("movie.movieTag.controller", () => {
	beforeEach(async () => {
		// 外部キー制約の順番に合わせて削除
		await db.delete(movieMovieTags);
		await db.delete(movieTags);
		await db.delete(movies);
	});

	describe("GET /api/movie/tags", () => {
		it("動画に紐付いた通常タグを返す", async () => {
			const [movie] = await db
				.insert(movies)
				.values({ title: "テスト動画", r2_key: "test/video.mp4" })
				.returning();
			const [tag1, tag2] = await db
				.insert(movieTags)
				.values([{ name: "アクション" }, { name: "SF" }])
				.returning();
			await db.insert(movieMovieTags).values([
				{ movie_id: movie.id, tag_id: tag1.id },
				{ movie_id: movie.id, tag_id: tag2.id },
			]);
			const res = await request(app).get("/api/movie/tags");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("いずれの動画にも紐付いていないタグは返さない", async () => {
			await db.insert(movieTags).values([{ name: "孤立タグ" }]);
			const res = await request(app).get("/api/movie/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("タグがない場合は空配列を返す", async () => {
			const res = await request(app).get("/api/movie/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});
	});

	describe("POST /api/movie/tags", () => {
		it("タグを新規作成して201を返す", async () => {
			const res = await request(app)
				.post("/api/movie/tags")
				.send({ name: "ホラー" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("ホラー");
			expect(res.body.id).toBeDefined();
		});

		it("名前なしで400を返す", async () => {
			const res = await request(app).post("/api/movie/tags").send({});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/movie/tags/:tagId", () => {
		it("タグを削除して204を返す", async () => {
			const [tag] = await db
				.insert(movieTags)
				.values({ name: "削除対象" })
				.returning();
			const res = await request(app).delete(`/api/movie/tags/${tag.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDで404を返す", async () => {
			const res = await request(app).delete("/api/movie/tags/99999");
			expect(res.status).toBe(404);
		});
	});

	describe("GET /api/movie/:id/tags", () => {
		it("動画のタグ一覧を返す", async () => {
			const [movie] = await db
				.insert(movies)
				.values({ title: "動画A", r2_key: "movie/a.mp4" })
				.returning();
			const [tag] = await db
				.insert(movieTags)
				.values({ name: "コメディ" })
				.returning();
			await db
				.insert(movieMovieTags)
				.values({ movie_id: movie.id, tag_id: tag.id });

			const res = await request(app).get(`/api/movie/${movie.id}/tags`);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("コメディ");
		});
	});

	describe("POST /api/movie/:id/tags", () => {
		it("動画にタグを付けて201を返す", async () => {
			const [movie] = await db
				.insert(movies)
				.values({ title: "動画B", r2_key: "movie/b.mp4" })
				.returning();
			const [tag] = await db
				.insert(movieTags)
				.values({ name: "ドラマ" })
				.returning();

			const res = await request(app)
				.post(`/api/movie/${movie.id}/tags`)
				.send({ tag_id: tag.id });
			expect(res.status).toBe(201);
			expect(res.body.movie_id).toBe(movie.id);
			expect(res.body.tag_id).toBe(tag.id);
		});

		it("同じタグを二重付けしても201を返す", async () => {
			const [movie] = await db
				.insert(movies)
				.values({ title: "動画C", r2_key: "movie/c.mp4" })
				.returning();
			const [tag] = await db
				.insert(movieTags)
				.values({ name: "アニメ" })
				.returning();
			await db
				.insert(movieMovieTags)
				.values({ movie_id: movie.id, tag_id: tag.id });

			const res = await request(app)
				.post(`/api/movie/${movie.id}/tags`)
				.send({ tag_id: tag.id });
			// 冪等に処理されること
			expect(res.status).toBe(201);
		});

		it("tag_id未指定で400を返す", async () => {
			const [movie] = await db
				.insert(movies)
				.values({ title: "動画D", r2_key: "movie/d.mp4" })
				.returning();
			const res = await request(app)
				.post(`/api/movie/${movie.id}/tags`)
				.send({});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/movie/:id/tags/:tagId", () => {
		it("動画からタグを外して204を返す", async () => {
			const [movie] = await db
				.insert(movies)
				.values({ title: "動画E", r2_key: "movie/e.mp4" })
				.returning();
			const [tag] = await db
				.insert(movieTags)
				.values({ name: "ファンタジー" })
				.returning();
			await db
				.insert(movieMovieTags)
				.values({ movie_id: movie.id, tag_id: tag.id });

			const res = await request(app).delete(
				`/api/movie/${movie.id}/tags/${tag.id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しない紐付けで404を返す", async () => {
			const [movie] = await db
				.insert(movies)
				.values({ title: "動画F", r2_key: "movie/f.mp4" })
				.returning();
			const res = await request(app).delete(
				`/api/movie/${movie.id}/tags/99999`,
			);
			expect(res.status).toBe(404);
		});
	});
});
