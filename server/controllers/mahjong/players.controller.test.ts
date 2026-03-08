import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	gameScores,
	games,
	matches,
	matchPlayers,
	players,
} from "../../../db/schema/mahjong.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createPlayer,
	deletePlayer,
	getAllPlayers,
	getPlayerById,
	updatePlayer,
} from "./players.controller.js";

const app = express();
app.use(express.json());

app.get("/api/mahjong/players", asyncHandler(getAllPlayers));
app.get("/api/mahjong/players/:id", asyncHandler(getPlayerById));
app.post("/api/mahjong/players", asyncHandler(createPlayer));
app.put("/api/mahjong/players/:id", asyncHandler(updatePlayer));
app.delete("/api/mahjong/players/:id", asyncHandler(deletePlayer));
app.use(errorHandler);

const cleanupAll = async () => {
	await db.delete(gameScores);
	await db.delete(games);
	await db.delete(matchPlayers);
	await db.delete(matches);
	await db.delete(players);
};

describe("mahjong.players.controller", () => {
	beforeEach(async () => {
		await cleanupAll();
	});

	describe("GET /api/mahjong/players", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/mahjong/players");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("プレーヤー一覧を返す", async () => {
			await db.insert(players).values([
				{ name: "Player A", color: "#FF0000" },
				{ name: "Player B", color: "#00FF00" },
			]);
			const res = await request(app).get("/api/mahjong/players");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("GET /api/mahjong/players/:id", () => {
		it("指定IDのプレーヤーを返す", async () => {
			const rows = await db
				.insert(players)
				.values({ name: "Test Player", color: "#FFFFFF" })
				.returning();
			const res = await request(app).get(`/api/mahjong/players/${rows[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Test Player");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/mahjong/players/99999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/mahjong/players/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/mahjong/players", () => {
		it("新規作成できる", async () => {
			const res = await request(app)
				.post("/api/mahjong/players")
				.send({ name: "New Player", color: "#123456" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("New Player");
			expect(res.body.color).toBe("#123456");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/mahjong/players")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/mahjong/players/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(players)
				.values({ name: "Old Name", color: "#000000" })
				.returning();
			const res = await request(app)
				.put(`/api/mahjong/players/${rows[0].id}`)
				.send({ name: "New Name", color: "#FFFFFF" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("New Name");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/mahjong/players/99999")
				.send({ name: "Name", color: "#000000" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/mahjong/players/abc")
				.send({ name: "Name", color: "#000000" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/mahjong/players/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(players)
				.values({ name: "Delete Me", color: "#FF0000" })
				.returning();
			const res = await request(app).delete(
				`/api/mahjong/players/${rows[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/mahjong/players/99999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/mahjong/players/abc");
			expect(res.status).toBe(400);
		});
	});
});
