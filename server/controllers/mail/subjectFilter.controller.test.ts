import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { subjectFilters } from "../../../db/schema/mail.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createSubjectFilter,
	deleteSubjectFilter,
	getAllSubjectFilters,
	updateSubjectFilter,
} from "./subjectFilter.controller.js";

const app = express();
app.use(express.json());
app.get("/api/mail/subject-filter", asyncHandler(getAllSubjectFilters));
app.post("/api/mail/subject-filter", asyncHandler(createSubjectFilter));
app.put("/api/mail/subject-filter/:id", asyncHandler(updateSubjectFilter));
app.delete("/api/mail/subject-filter/:id", asyncHandler(deleteSubjectFilter));
app.use(errorHandler);

describe("mail.subjectFilter.controller", () => {
	beforeEach(async () => {
		await db.delete(subjectFilters);
	});

	afterEach(async () => {
		await db.delete(subjectFilters);
	});

	describe("GET /api/mail/subject-filter", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/mail/subject-filter");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("登録済みの件名フィルター一覧を返す", async () => {
			await db
				.insert(subjectFilters)
				.values({ keyword: "GitHub", memo: "GitHub通知" });

			const res = await request(app).get("/api/mail/subject-filter");
			expect(res.status).toBe(200);
			expect(res.body).toHaveLength(1);
			expect(res.body[0].keyword).toBe("GitHub");
			expect(res.body[0].memo).toBe("GitHub通知");
		});
	});

	describe("POST /api/mail/subject-filter", () => {
		it("キーワードを追加して201を返す", async () => {
			const res = await request(app)
				.post("/api/mail/subject-filter")
				.send({ keyword: "SSH key", memo: "GitHub SSH通知" });

			expect(res.status).toBe(201);
			expect(res.body.keyword).toBe("SSH key");
			expect(res.body.memo).toBe("GitHub SSH通知");
		});

		it("memoなしでも追加できる", async () => {
			const res = await request(app)
				.post("/api/mail/subject-filter")
				.send({ keyword: "無視するキーワード" });

			expect(res.status).toBe(201);
			expect(res.body.keyword).toBe("無視するキーワード");
			expect(res.body.memo).toBeNull();
		});

		it("keywordが空の場合は400を返す", async () => {
			const res = await request(app)
				.post("/api/mail/subject-filter")
				.send({ keyword: "" });

			expect(res.status).toBe(400);
		});

		it("keywordがない場合は400を返す", async () => {
			const res = await request(app)
				.post("/api/mail/subject-filter")
				.send({ memo: "メモだけ" });

			expect(res.status).toBe(400);
		});

		it("重複するkeywordの場合は409を返す", async () => {
			await db
				.insert(subjectFilters)
				.values({ keyword: "duplicate", memo: null });

			const res = await request(app)
				.post("/api/mail/subject-filter")
				.send({ keyword: "duplicate" });

			expect(res.status).toBe(409);
		});
	});

	describe("PUT /api/mail/subject-filter/:id", () => {
		it("エントリを更新して200を返す", async () => {
			const [entry] = await db
				.insert(subjectFilters)
				.values({ keyword: "old keyword", memo: null })
				.returning();

			const res = await request(app)
				.put(`/api/mail/subject-filter/${entry.id}`)
				.send({ keyword: "updated keyword", memo: "更新済み" });

			expect(res.status).toBe(200);
			expect(res.body.keyword).toBe("updated keyword");
			expect(res.body.memo).toBe("更新済み");
		});

		it("存在しないIDの場合は404を返す", async () => {
			const res = await request(app)
				.put("/api/mail/subject-filter/99999")
				.send({ keyword: "test" });

			expect(res.status).toBe(404);
		});

		it("keywordが空の場合は400を返す", async () => {
			const [entry] = await db
				.insert(subjectFilters)
				.values({ keyword: "test", memo: null })
				.returning();

			const res = await request(app)
				.put(`/api/mail/subject-filter/${entry.id}`)
				.send({ keyword: "" });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/mail/subject-filter/:id", () => {
		it("エントリを削除して204を返す", async () => {
			const [entry] = await db
				.insert(subjectFilters)
				.values({ keyword: "delete me", memo: null })
				.returning();

			const res = await request(app).delete(
				`/api/mail/subject-filter/${entry.id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないIDの場合は404を返す", async () => {
			const res = await request(app).delete("/api/mail/subject-filter/99999");
			expect(res.status).toBe(404);
		});

		it("無効なIDの場合は400を返す", async () => {
			const res = await request(app).delete("/api/mail/subject-filter/abc");
			expect(res.status).toBe(400);
		});
	});
});
