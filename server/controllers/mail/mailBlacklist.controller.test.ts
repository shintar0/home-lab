import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mailBlacklist } from "../../../db/schema/mail.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createMailBlacklist,
	deleteMailBlacklist,
	getAllMailBlacklist,
	updateMailBlacklist,
} from "./mailBlacklist.controller.js";

const app = express();
app.use(express.json());
app.get("/api/mail/blacklist", asyncHandler(getAllMailBlacklist));
app.post("/api/mail/blacklist", asyncHandler(createMailBlacklist));
app.put("/api/mail/blacklist/:id", asyncHandler(updateMailBlacklist));
app.delete("/api/mail/blacklist/:id", asyncHandler(deleteMailBlacklist));
app.use(errorHandler);

describe("mail.mailBlacklist.controller", () => {
	beforeEach(async () => {
		await db.delete(mailBlacklist);
	});

	afterEach(async () => {
		await db.delete(mailBlacklist);
	});

	describe("GET /api/mail/blacklist", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/mail/blacklist");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("登録済みのブラックリストを返す", async () => {
			await db
				.insert(mailBlacklist)
				.values({ email: "spam@example.com", memo: "スパム業者" });

			const res = await request(app).get("/api/mail/blacklist");
			expect(res.status).toBe(200);
			expect(res.body).toHaveLength(1);
			expect(res.body[0].email).toBe("spam@example.com");
			expect(res.body[0].memo).toBe("スパム業者");
		});
	});

	describe("POST /api/mail/blacklist", () => {
		it("メールアドレスを追加して201を返す", async () => {
			const res = await request(app)
				.post("/api/mail/blacklist")
				.send({ email: "new@example.com", memo: "テスト" });

			expect(res.status).toBe(201);
			expect(res.body.email).toBe("new@example.com");
			expect(res.body.memo).toBe("テスト");
		});

		it("memoなしでも追加できる", async () => {
			const res = await request(app)
				.post("/api/mail/blacklist")
				.send({ email: "nomemo@example.com" });

			expect(res.status).toBe(201);
			expect(res.body.email).toBe("nomemo@example.com");
			expect(res.body.memo).toBeNull();
		});

		it("無効なメールアドレスの場合は400を返す", async () => {
			const res = await request(app)
				.post("/api/mail/blacklist")
				.send({ email: "not-an-email" });

			expect(res.status).toBe(400);
		});

		it("emailがない場合は400を返す", async () => {
			const res = await request(app)
				.post("/api/mail/blacklist")
				.send({ memo: "メモだけ" });

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/mail/blacklist/:id", () => {
		it("エントリを更新して200を返す", async () => {
			const [entry] = await db
				.insert(mailBlacklist)
				.values({ email: "old@example.com", memo: null })
				.returning();

			const res = await request(app)
				.put(`/api/mail/blacklist/${entry.id}`)
				.send({ email: "updated@example.com", memo: "更新済み" });

			expect(res.status).toBe(200);
			expect(res.body.email).toBe("updated@example.com");
			expect(res.body.memo).toBe("更新済み");
		});

		it("存在しないIDの場合は404を返す", async () => {
			const res = await request(app)
				.put("/api/mail/blacklist/99999")
				.send({ email: "test@example.com" });

			expect(res.status).toBe(404);
		});

		it("無効なメールアドレスの場合は400を返す", async () => {
			const [entry] = await db
				.insert(mailBlacklist)
				.values({ email: "test@example.com", memo: null })
				.returning();

			const res = await request(app)
				.put(`/api/mail/blacklist/${entry.id}`)
				.send({ email: "invalid" });

			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/mail/blacklist/:id", () => {
		it("エントリを削除して204を返す", async () => {
			const [entry] = await db
				.insert(mailBlacklist)
				.values({ email: "delete@example.com", memo: null })
				.returning();

			const res = await request(app).delete(`/api/mail/blacklist/${entry.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないIDの場合は404を返す", async () => {
			const res = await request(app).delete("/api/mail/blacklist/99999");
			expect(res.status).toBe(404);
		});

		it("無効なIDの場合は400を返す", async () => {
			const res = await request(app).delete("/api/mail/blacklist/abc");
			expect(res.status).toBe(400);
		});
	});
});
