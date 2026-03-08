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
	createMatch,
	deleteMatch,
	getAllMatches,
	getMatchById,
	updateMatch,
} from "./matches.controller.js";

const app = express();
app.use(express.json());

app.get("/api/mahjong/matches", asyncHandler(getAllMatches));
app.get("/api/mahjong/matches/:id", asyncHandler(getMatchById));
app.post("/api/mahjong/matches", asyncHandler(createMatch));
app.put("/api/mahjong/matches/:id", asyncHandler(updateMatch));
app.delete("/api/mahjong/matches/:id", asyncHandler(deleteMatch));
app.use(errorHandler);

const cleanupAll = async () => {
	await db.delete(gameScores);
	await db.delete(games);
	await db.delete(matchPlayers);
	await db.delete(matches);
	await db.delete(players);
};

const insertPlayers = async () => {
	return await db
		.insert(players)
		.values([
			{ name: "Player A", color: "#FF0000" },
			{ name: "Player B", color: "#00FF00" },
			{ name: "Player C", color: "#0000FF" },
			{ name: "Player D", color: "#FFFF00" },
		])
		.returning();
};

const validMatchBody = (playerIds: number[]) => ({
	played_at: "2025-01-01T12:00:00Z",
	name: "Test Match",
	location: "Tokyo",
	match_type: 4,
	game_fee: 0,
	fly_threshold: 0,
	rate: 50,
	chip_rate: 100,
	uma_type: "10-20",
	bottom_uma: 0,
	player_ids: playerIds,
});

describe("mahjong.matches.controller", () => {
	beforeEach(async () => {
		await cleanupAll();
	});

	describe("GET /api/mahjong/matches", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/mahjong/matches");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("対局一覧をプレーヤー情報付きで返す", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(ids.slice(0, 4)));
			const res = await request(app).get("/api/mahjong/matches");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].player_ids.length).toBe(4);
		});
	});

	describe("GET /api/mahjong/matches/:id", () => {
		it("対局詳細を返す", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const createRes = await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(ids.slice(0, 4)));
			const res = await request(app).get(
				`/api/mahjong/matches/${createRes.body.id}`,
			);
			expect(res.status).toBe(200);
			expect(res.body.players.length).toBe(4);
			expect(res.body.games).toEqual([]);
		});

		it("players に chip と chip_profit が含まれる", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			// chip_rate=100 で chips=[25, 20, 18, 17] を登録
			const createRes = await request(app)
				.post("/api/mahjong/matches")
				.send({
					...validMatchBody(ids.slice(0, 4)),
					chip_rate: 100,
					chips: [25, 20, 18, 17],
				});
			const res = await request(app).get(
				`/api/mahjong/matches/${createRes.body.id}`,
			);
			expect(res.status).toBe(200);
			// chip_profit = (chip - 20) × 100
			const p0 = res.body.players.find((p: { id: number }) => p.id === ids[0]);
			expect(p0.chip).toBe(25);
			expect(p0.chip_profit).toBe(500); // (25-20)*100
			const p2 = res.body.players.find((p: { id: number }) => p.id === ids[2]);
			expect(p2.chip).toBe(18);
			expect(p2.chip_profit).toBe(-200); // (18-20)*100
		});

		it("ゲームが複数ある対局の詳細を返す", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const createRes = await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(ids.slice(0, 4)));
			const matchId = createRes.body.id;
			// ゲームを2つ追加
			await db.insert(games).values({ match_id: matchId });
			await db.insert(games).values({ match_id: matchId });
			const res = await request(app).get(`/api/mahjong/matches/${matchId}`);
			expect(res.status).toBe(200);
			expect(res.body.games.length).toBe(2);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/mahjong/matches/99999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/mahjong/matches/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/mahjong/matches", () => {
		it("新規作成できる", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const res = await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(ids.slice(0, 4)));
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("Test Match");
		});

		it("3麻（3人）でも作成できる", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const body = {
				...validMatchBody(ids.slice(0, 3)),
				match_type: 3,
			};
			const res = await request(app).post("/api/mahjong/matches").send(body);
			expect(res.status).toBe(201);
			expect(res.body.match_type).toBe(3);
		});

		it("chips を指定すると match_players に保存される", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const createRes = await request(app)
				.post("/api/mahjong/matches")
				.send({ ...validMatchBody(ids.slice(0, 4)), chips: [22, 20, 19, 19] });
			expect(createRes.status).toBe(201);
			// 詳細取得でchipが反映されているか確認
			const detailRes = await request(app).get(
				`/api/mahjong/matches/${createRes.body.id}`,
			);
			const player0 = detailRes.body.players.find(
				(p: { id: number }) => p.id === ids[0],
			);
			expect(player0.chip).toBe(22);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/mahjong/matches")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});

		it("プレーヤーが2人以下 → 400", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const res = await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(ids.slice(0, 2)));
			expect(res.status).toBe(400);
		});

		it("プレーヤーが5人以上 → 400", async () => {
			const playerRows = await db
				.insert(players)
				.values(
					Array.from({ length: 5 }, (_, i) => ({
						name: `P${i + 1}`,
						color: "#000000",
					})),
				)
				.returning();
			const res = await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(playerRows.map((p) => p.id)));
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/mahjong/matches/:id", () => {
		it("更新できる", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const createRes = await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(ids.slice(0, 4)));
			const res = await request(app)
				.put(`/api/mahjong/matches/${createRes.body.id}`)
				.send({ ...validMatchBody(ids.slice(0, 4)), name: "Updated Match" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("Updated Match");
		});

		it("chips を更新すると match_players に反映される", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const createRes = await request(app)
				.post("/api/mahjong/matches")
				.send({ ...validMatchBody(ids.slice(0, 4)), chips: [20, 20, 20, 20] });
			await request(app)
				.put(`/api/mahjong/matches/${createRes.body.id}`)
				.send({ ...validMatchBody(ids.slice(0, 4)), chips: [25, 20, 18, 17] });
			const detailRes = await request(app).get(
				`/api/mahjong/matches/${createRes.body.id}`,
			);
			const player0 = detailRes.body.players.find(
				(p: { id: number }) => p.id === ids[0],
			);
			expect(player0.chip).toBe(25);
		});

		it("存在しないID → 404", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const res = await request(app)
				.put("/api/mahjong/matches/99999")
				.send(validMatchBody(ids.slice(0, 4)));
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/mahjong/matches/:id", () => {
		it("削除できる", async () => {
			const playerRows = await insertPlayers();
			const ids = playerRows.map((p) => p.id);
			const createRes = await request(app)
				.post("/api/mahjong/matches")
				.send(validMatchBody(ids.slice(0, 4)));
			const res = await request(app).delete(
				`/api/mahjong/matches/${createRes.body.id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/mahjong/matches/99999");
			expect(res.status).toBe(404);
		});
	});
});
