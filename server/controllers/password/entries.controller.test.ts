import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { entries } from "../../../db/schema/password.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createPasswordEntry,
	deletePasswordEntry,
	getAllPasswordEntries,
	updatePasswordEntry,
} from "./entries.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/password/entries", asyncHandler(getAllPasswordEntries));
app.post("/api/password/entries", asyncHandler(createPasswordEntry));
app.put("/api/password/entries/:id", asyncHandler(updatePasswordEntry));
app.delete("/api/password/entries/:id", asyncHandler(deletePasswordEntry));
app.use(errorHandler);

describe("password.entries.controller", () => {
	beforeEach(async () => {
		await db.delete(entries);
	});

	describe("GET /api/password/entries", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/password/entries");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("エントリの一覧を返す", async () => {
			await db.insert(entries).values({
				service_name: "Test Entry",
				login_id: "testuser",
				password: "testpass",
				login_type: "id_pw",
			});

			const res = await request(app).get("/api/password/entries");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].serviceName).toBe("Test Entry");
		});
	});

	describe("POST /api/password/entries", () => {
		it("エントリを新規作成する", async () => {
			const newEntry = {
				serviceName: "New Entry",
				credential: {
					loginType: "id_pw",
					loginId: "newuser",
					password: "newpass",
				},
			};

			const res = await request(app)
				.post("/api/password/entries")
				.send(newEntry);
			expect(res.status).toBe(201);
			expect(res.body.serviceName).toBe("New Entry");
		});

		it("無効なリクエストボディでエラーを返す", async () => {
			const res = await request(app)
				.post("/api/password/entries")
				.send({ invalid: "data" });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/password/entries/:id", () => {
		it("エントリを更新する", async () => {
			const entry = await db
				.insert(entries)
				.values({
					service_name: "Old Entry",
					login_id: "olduser",
					password: "oldpass",
					login_type: "id_pw",
				})
				.returning();

			const updatedData = {
				serviceName: "Updated Entry",
				credential: {
					loginType: "id_pw",
					loginId: "updateduser",
					password: "updatedpass",
				},
			};

			const res = await request(app)
				.put(`/api/password/entries/${entry[0].id}`)
				.send(updatedData);
			expect(res.status).toBe(200);
			expect(res.body.serviceName).toBe("Updated Entry");
		});

		it("存在しないIDでエラーを返す", async () => {
			const res = await request(app)
				.put("/api/password/entries/9999")
				.send({
					serviceName: "Nonexistent Entry",
					credential: {
						loginType: "id_pw",
						loginId: "nonexistentuser",
						password: "nonexistentpass",
					},
				});
			expect(res.status).toBe(404);
		});

		it("無効なリクエストボディでエラーを返す", async () => {
			const entry = await db
				.insert(entries)
				.values({
					service_name: "Old Entry",
					login_id: "olduser",
					password: "oldpass",
					login_type: "id_pw",
				})
				.returning();

			const res = await request(app)
				.put(`/api/password/entries/${entry[0].id}`)
				.send({ invalid: "data" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/password/entries/:id", () => {
		it("エントリを削除する", async () => {
			const entry = await db
				.insert(entries)
				.values({
					service_name: "Entry to Delete",
					login_id: "deleteuser",
					password: "deletepass",
					login_type: "id_pw",
				})
				.returning();

			const res = await request(app).delete(
				`/api/password/entries/${entry[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないIDでエラーを返す", async () => {
			const res = await request(app).delete("/api/password/entries/9999");
			expect(res.status).toBe(404);
		});
	});
});
