import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { myClubs } from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createMyClub,
	deleteMyClub,
	getAllMyClubs,
	getMyClubById,
	updateMyClub,
} from "./my-clubs.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/my-clubs", asyncHandler(getAllMyClubs));
app.get("/api/golf/my-clubs/:id", asyncHandler(getMyClubById));
app.post("/api/golf/my-clubs", asyncHandler(createMyClub));
app.put("/api/golf/my-clubs/:id", asyncHandler(updateMyClub));
app.delete("/api/golf/my-clubs/:id", asyncHandler(deleteMyClub));
app.use(errorHandler);

describe("golf.my-clubs.controller", () => {
	beforeEach(async () => {
		await db.delete(myClubs);
	});

	describe("GET /api/golf/my-clubs", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/my-clubs");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("マイクラブ一覧を返す", async () => {
			await db.insert(myClubs).values([
				{
					name: "ドライバー",
					club_number: "1W",
					product_name: "AiSmoke",
					loft_angle: 10.5,
				},
				{
					name: "サンドウェッジ",
					club_number: "SW",
					product_name: "Vokey SM10",
					loft_angle: 54.0,
				},
			]);
			const res = await request(app).get("/api/golf/my-clubs");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("ロフト角の昇順（nullは末尾）で並んでいる", async () => {
			await db.insert(myClubs).values([
				{ name: "サンドウェッジ", club_number: "SW", loft_angle: 54.0 },
				{ name: "ドライバー", club_number: "1W", loft_angle: 10.5 },
				{ name: "パター", club_number: "PT", loft_angle: null },
				{ name: "7番アイアン", club_number: "7I", loft_angle: 32.0 },
			]);
			const res = await request(app).get("/api/golf/my-clubs");
			expect(res.status).toBe(200);
			expect(
				res.body.map((c: { club_number: string }) => c.club_number),
			).toEqual(["1W", "7I", "SW", "PT"]);
		});
	});

	describe("GET /api/golf/my-clubs/:id", () => {
		it("指定IDのマイクラブを返す", async () => {
			const rows = await db
				.insert(myClubs)
				.values({
					name: "7番アイアン",
					club_number: "7I",
					product_name: "AiSmoke",
					loft_angle: 32.0,
				})
				.returning();
			const res = await request(app).get(`/api/golf/my-clubs/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("7番アイアン");
			expect(res.body.club_number).toBe("7I");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/golf/my-clubs/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/my-clubs/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/my-clubs", () => {
		it("新規作成できる（全フィールド）", async () => {
			const res = await request(app).post("/api/golf/my-clubs").send({
				name: "ドライバー",
				product_name: "AiSmoke",
				club_number: "1W",
				loft_angle: 10.5,
			});
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("ドライバー");
			expect(res.body.product_name).toBe("AiSmoke");
			expect(res.body.club_number).toBe("1W");
			expect(res.body.loft_angle).toBe(10.5);
		});

		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app).post("/api/golf/my-clubs").send({
				name: "ピッチングウェッジ",
				club_number: "PW",
			});
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("ピッチングウェッジ");
			expect(res.body.product_name).toBeNull();
			expect(res.body.loft_angle).toBeNull();
		});

		it("nameがない → 400", async () => {
			const res = await request(app).post("/api/golf/my-clubs").send({
				club_number: "1W",
			});
			expect(res.status).toBe(400);
		});

		it("club_numberがない → 400", async () => {
			const res = await request(app).post("/api/golf/my-clubs").send({
				name: "ドライバー",
			});
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/my-clubs/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(myClubs)
				.values({ name: "旧名", club_number: "1W" })
				.returning();
			const res = await request(app)
				.put(`/api/golf/my-clubs/${rows[0].id}`)
				.send({
					name: "ドライバー",
					club_number: "1W",
					product_name: "AiSmoke Max",
					loft_angle: 9.0,
				});
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("ドライバー");
			expect(res.body.product_name).toBe("AiSmoke Max");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/my-clubs/999")
				.send({ name: "test", club_number: "1W" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/my-clubs/abc")
				.send({ name: "test", club_number: "1W" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/my-clubs/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(myClubs)
				.values({ name: "削除対象", club_number: "SW" })
				.returning();
			const res = await request(app).delete(`/api/golf/my-clubs/${rows[0].id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/my-clubs/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/my-clubs/abc");
			expect(res.status).toBe(400);
		});
	});
});
