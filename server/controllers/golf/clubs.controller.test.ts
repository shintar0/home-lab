import { sql } from "drizzle-orm";
import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createClub,
	deleteClub,
	getAllClubs,
	getClubById,
	updateClub,
} from "./clubs.controller.js";

const app = express();
app.use(express.json());

app.get("/api/golf/clubs", asyncHandler(getAllClubs));
app.get("/api/golf/clubs/:id", asyncHandler(getClubById));
app.post("/api/golf/clubs", asyncHandler(createClub));
app.put("/api/golf/clubs/:id", asyncHandler(updateClub));
app.delete("/api/golf/clubs/:id", asyncHandler(deleteClub));
app.use(errorHandler);

describe("golf.clubs.controller", () => {
	beforeEach(async () => {
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);
	});

	describe("GET /api/golf/clubs", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/clubs");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("ゴルフ場一覧を返す", async () => {
			await db.insert(clubs).values([{ name: "Club 1" }, { name: "Club 2" }]);
			const res = await request(app).get("/api/golf/clubs");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/golf/clubs/:id", () => {
		it("指定IDのゴルフ場を返す", async () => {
			const rows = await db
				.insert(clubs)
				.values({ name: "Test Club", address: "Tokyo" })
				.returning();
			const res = await request(app).get(`/api/golf/clubs/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Test Club");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/golf/clubs/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/clubs/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/clubs", () => {
		it("新規作成できる（全フィールド）", async () => {
			const res = await request(app).post("/api/golf/clubs").send({
				name: "New Club",
				address: "Osaka",
				latitude: 34.6937,
				longitude: 135.5023,
			});
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("New Club");
		});

		it("visited=true で未訪問フラグを立てて作成できる", async () => {
			const res = await request(app)
				.post("/api/golf/clubs")
				.send({ name: "Wishlist Club", visited: false });
			expect(res.status).toBe(201);
			expect(res.body.visited).toBe(false);
		});

		it("visited 省略時は false がデフォルトになる", async () => {
			const res = await request(app)
				.post("/api/golf/clubs")
				.send({ name: "Default Visited Club" });
			expect(res.status).toBe(201);
			expect(res.body.visited).toBe(false);
		});

		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app)
				.post("/api/golf/clubs")
				.send({ name: "Minimal Club" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("Minimal Club");
			expect(res.body.address).toBeNull();
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/clubs")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/clubs/:id", () => {
		it("更新できる", async () => {
			const rows = await db.insert(clubs).values({ name: "Old" }).returning();
			const res = await request(app)
				.put(`/api/golf/clubs/${rows[0].id}`)
				.send({ name: "Updated", address: "Kyoto" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated");
		});

		it("visited フラグを true に更新できる", async () => {
			const rows = await db
				.insert(clubs)
				.values({ name: "Unvisited Club", visited: false })
				.returning();
			const res = await request(app)
				.put(`/api/golf/clubs/${rows[0].id}`)
				.send({ name: "Unvisited Club", visited: true });
			expect(res.status).toBe(200);
			expect(res.body.visited).toBe(true);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/clubs/999")
				.send({ name: "Updated" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/clubs/abc")
				.send({ name: "Updated" });
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/golf/clubs/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/clubs/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(clubs)
				.values({ name: "Delete Me" })
				.returning();
			const res = await request(app).delete(`/api/golf/clubs/${rows[0].id}`);
			expect(res.status).toBe(204);

			const check = await db
				.select()
				.from(clubs)
				.where(sql`${clubs.id} = ${rows[0].id}`);
			expect(check.length).toBe(0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/clubs/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/clubs/abc");
			expect(res.status).toBe(400);
		});
	});
});
