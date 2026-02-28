import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { spots } from "../../../db/schema/spot.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createSpot,
	deleteSpot,
	getAllSpots,
	getSpotById,
	updateSpot,
} from "./spots.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/spots", asyncHandler(getAllSpots));
app.get("/api/spots/:id", asyncHandler(getSpotById));
app.post("/api/spots", asyncHandler(createSpot));
app.put("/api/spots/:id", asyncHandler(updateSpot));
app.delete("/api/spots/:id", asyncHandler(deleteSpot));
app.use(errorHandler);

/** テスト用スポットの最低限のデータ */
const baseSpot = {
	name: "テスト食堂",
	genre: "restaurant",
	visited: false,
};

describe("spot.spots.controller", () => {
	beforeEach(async () => {
		await db.delete(spots);
	});

	describe("GET /api/spots", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/spots");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("スポット一覧を返す", async () => {
			await db.insert(spots).values([
				{ name: "食堂A", genre: "restaurant", visited: false },
				{ name: "宿B", genre: "accommodation", visited: true },
			]);
			const res = await request(app).get("/api/spots");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("ジャンルでフィルタリングできる", async () => {
			await db.insert(spots).values([
				{ name: "食堂A", genre: "restaurant", visited: false },
				{ name: "遊園地B", genre: "leisure", visited: false },
			]);
			const res = await request(app).get("/api/spots?genre=restaurant");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("食堂A");
		});

		it("訪問済みでフィルタリングできる", async () => {
			await db.insert(spots).values([
				{ name: "食堂A", genre: "restaurant", visited: false },
				{ name: "食堂B", genre: "restaurant", visited: true },
			]);
			const res = await request(app).get("/api/spots?visited=true");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("食堂B");
		});
	});

	describe("GET /api/spots/:id", () => {
		it("指定IDのスポットを返す", async () => {
			const inserted = await db.insert(spots).values(baseSpot).returning();
			const res = await request(app).get(`/api/spots/${inserted[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("テスト食堂");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/spots/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/spots/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/spots", () => {
		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app).post("/api/spots").send(baseSpot);
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("テスト食堂");
			expect(res.body.genre).toBe("restaurant");
			expect(res.body.visited).toBe(false);
		});

		it("新規作成できる（全フィールド）", async () => {
			const res = await request(app)
				.post("/api/spots")
				.send({
					name: "高級旅館",
					genre: "accommodation",
					tags: ["高級", "温泉"],
					lat: 35.6811,
					lng: 139.7671,
					address: "東京都千代田区",
					url: "https://example.com",
					memo: "いつか泊まりたい",
					visited: true,
					visited_date: "2024-03-15",
					rating: 5,
				});
			expect(res.status).toBe(201);
			expect(res.body.tags).toEqual(["高級", "温泉"]);
			expect(res.body.rating).toBe(5);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app).post("/api/spots").send({ invalid: true });
			expect(res.status).toBe(400);
		});

		it("不正なジャンル → 400", async () => {
			const res = await request(app)
				.post("/api/spots")
				.send({ name: "テスト", genre: "invalid_genre", visited: false });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/spots/:id", () => {
		it("更新できる", async () => {
			const inserted = await db.insert(spots).values(baseSpot).returning();
			const res = await request(app).put(`/api/spots/${inserted[0].id}`).send({
				name: "更新後食堂",
				genre: "restaurant",
				visited: true,
				visited_date: "2024-06-01",
				rating: 4,
			});
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("更新後食堂");
			expect(res.body.visited).toBe(true);
			expect(res.body.rating).toBe(4);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/spots/9999").send(baseSpot);
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/spots/abc").send(baseSpot);
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/spots/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/spots/:id", () => {
		it("削除できる", async () => {
			const inserted = await db.insert(spots).values(baseSpot).returning();
			const res = await request(app).delete(`/api/spots/${inserted[0].id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/spots/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/spots/abc");
			expect(res.status).toBe(400);
		});
	});
});
