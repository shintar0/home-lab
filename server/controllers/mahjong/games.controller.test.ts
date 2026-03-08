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
import { createGame, deleteGame, updateGame } from "./games.controller.js";

const app = express();
app.use(express.json());

app.post("/api/mahjong/games", asyncHandler(createGame));
app.put("/api/mahjong/games/:id", asyncHandler(updateGame));
app.delete("/api/mahjong/games/:id", asyncHandler(deleteGame));
app.use(errorHandler);

const cleanupAll = async () => {
	await db.delete(gameScores);
	await db.delete(games);
	await db.delete(matchPlayers);
	await db.delete(matches);
	await db.delete(players);
};

const setupFixtures = async (matchType = 4) => {
	const playerCount = matchType === 3 ? 3 : 4;
	const playerRows = await db
		.insert(players)
		.values(
			Array.from({ length: playerCount }, (_, i) => ({
				name: `P${i + 1}`,
				color: ["#FF0000", "#00FF00", "#0000FF", "#FFFF00"][i],
			})),
		)
		.returning();

	const matchRow = await db
		.insert(matches)
		.values({
			played_at: new Date("2025-01-01T12:00:00Z"),
			match_type: matchType,
		})
		.returning();

	await db
		.insert(matchPlayers)
		.values(
			playerRows.map((p) => ({ match_id: matchRow[0].id, player_id: p.id })),
		);

	return { playerRows, matchRow: matchRow[0] };
};

describe("mahjong.games.controller", () => {
	beforeEach(async () => {
		await cleanupAll();
	});

	describe("POST /api/mahjong/games", () => {
		it("ゲームを作成できる", async () => {
			const { playerRows, matchRow } = await setupFixtures();
			const res = await request(app)
				.post("/api/mahjong/games")
				.send({
					match_id: matchRow.id,
					scores: playerRows.map((p, i) => ({
						player_id: p.id,
						score: 30000 + (i === 0 ? 3000 : -1000),
					})),
				});
			expect(res.status).toBe(201);
			expect(res.body.scores.length).toBe(4);
			// kaeshi_score（4麻はkaeshi=30000の差引き）が含まれることを確認
			const firstScore = res.body.scores.find(
				(s: { player_id: number }) => s.player_id === playerRows[0].id,
			);
			expect(firstScore.score).toBe(33000);
			expect(firstScore.kaeshi_score).toBe(3000); // 33000 - 30000
		});

		it("3麻（3人）でゲームを作成できる", async () => {
			const { playerRows, matchRow } = await setupFixtures(3);
			// 3麻: 35000持ち/40000返し、合計105000
			const res = await request(app)
				.post("/api/mahjong/games")
				.send({
					match_id: matchRow.id,
					scores: [
						{ player_id: playerRows[0].id, score: 50000 },
						{ player_id: playerRows[1].id, score: 40000 },
						{ player_id: playerRows[2].id, score: 15000 },
					],
				});
			expect(res.status).toBe(201);
			expect(res.body.scores.length).toBe(3);
			// 3麻のkaeshi=40000
			const topScore = res.body.scores.find(
				(s: { player_id: number }) => s.player_id === playerRows[0].id,
			);
			expect(topScore.kaeshi_score).toBe(10000); // 50000 - 40000
		});

		it("存在しないmatch_id → 作成されるがゲームに紐づく", async () => {
			// match_idのFK制約でエラーになることを確認（400か500系）
			const res = await request(app)
				.post("/api/mahjong/games")
				.send({
					match_id: 99999,
					scores: [{ player_id: 1, score: 25000 }],
				});
			expect(res.status).toBeGreaterThanOrEqual(400);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/mahjong/games")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});

		it("同一対局に複数ゲームを作成できる", async () => {
			const { playerRows, matchRow } = await setupFixtures();
			// ゲーム1
			const res1 = await request(app)
				.post("/api/mahjong/games")
				.send({
					match_id: matchRow.id,
					scores: playerRows.map((p, i) => ({
						player_id: p.id,
						score: i === 0 ? 40000 : 20000,
					})),
				});
			// ゲーム2
			const res2 = await request(app)
				.post("/api/mahjong/games")
				.send({
					match_id: matchRow.id,
					scores: playerRows.map((p, i) => ({
						player_id: p.id,
						score: i === 1 ? 40000 : 20000,
					})),
				});
			expect(res1.status).toBe(201);
			expect(res2.status).toBe(201);
			// 別々のゲームIDが発行される
			expect(res1.body.id).not.toBe(res2.body.id);
		});
	});

	describe("PUT /api/mahjong/games/:id", () => {
		it("スコアを更新できる", async () => {
			const { playerRows, matchRow } = await setupFixtures();
			const createRes = await request(app)
				.post("/api/mahjong/games")
				.send({
					match_id: matchRow.id,
					scores: playerRows.map((p) => ({
						player_id: p.id,
						score: 30000,
					})),
				});
			const res = await request(app)
				.put(`/api/mahjong/games/${createRes.body.id}`)
				.send({
					scores: playerRows.map((p, i) => ({
						player_id: p.id,
						score: 30000 + (i === 0 ? 6000 : -2000),
					})),
				});
			expect(res.status).toBe(200);
			// 更新後のkaeshi_scoreも含まれることを確認
			const firstScore = res.body.scores.find(
				(s: { player_id: number }) => s.player_id === playerRows[0].id,
			);
			expect(firstScore.score).toBe(36000);
			expect(firstScore.kaeshi_score).toBe(6000); // 36000 - 30000
		});

		it("存在しないID → 404", async () => {
			const { playerRows } = await setupFixtures();
			const res = await request(app)
				.put("/api/mahjong/games/99999")
				.send({
					scores: playerRows.map((p) => ({
						player_id: p.id,
						score: 30000,
					})),
				});
			expect(res.status).toBe(404);
		});
	});

	describe("DELETE /api/mahjong/games/:id", () => {
		it("削除できる", async () => {
			const { playerRows, matchRow } = await setupFixtures();
			const createRes = await request(app)
				.post("/api/mahjong/games")
				.send({
					match_id: matchRow.id,
					scores: playerRows.map((p) => ({
						player_id: p.id,
						score: 30000,
					})),
				});
			const res = await request(app).delete(
				`/api/mahjong/games/${createRes.body.id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/mahjong/games/99999");
			expect(res.status).toBe(404);
		});
	});
});
