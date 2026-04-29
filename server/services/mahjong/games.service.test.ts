import { describe, expect, it, vi } from "vitest";
import type { GameWithScores } from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { GamesRepository } from "../../repositories/mahjong/games.repository.js";
import {
	createGame,
	deleteGame,
	getMatchGames,
	updateGame,
} from "./games.service.js";

/** モック用のスコア付きゲームを生成するヘルパー */
const makeGameWithScores = (
	overrides: Partial<GameWithScores> = {},
): GameWithScores => ({
	id: 1,
	match_id: 1,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	scores: [
		{
			id: 1,
			game_id: 1,
			player_id: 1,
			score: 35000,
			player_name: "プレーヤー1",
			player_color: "#FF0000",
			kaeshi_score: 5000,
			created_at: new Date("2024-01-01T00:00:00.000Z"),
			updated_at: new Date("2024-01-01T00:00:00.000Z"),
		},
	],
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<GamesRepository> = {},
): GamesRepository => ({
	findByMatchId: vi.fn().mockResolvedValue([makeGameWithScores()]),
	create: vi.fn().mockResolvedValue(makeGameWithScores()),
	update: vi.fn().mockResolvedValue(makeGameWithScores()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMatchGames
// ----------------------------------------------------------------
describe("getMatchGames", () => {
	it("対局IDに紐づくゲーム一覧をスコア付きで返す", async () => {
		const game = makeGameWithScores({ match_id: 1 });
		const repo = mockRepo({ findByMatchId: vi.fn().mockResolvedValue([game]) });
		const result = await getMatchGames(1, repo);
		expect(result).toHaveLength(1);
		expect(result[0].match_id).toBe(1);
		expect(repo.findByMatchId).toHaveBeenCalledWith(1);
	});

	it("ゲームがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findByMatchId: vi.fn().mockResolvedValue([]) });
		const result = await getMatchGames(1, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createGame
// ----------------------------------------------------------------
describe("createGame", () => {
	it("ゲームとスコアを作成して返す", async () => {
		const game = makeGameWithScores();
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(game) });
		const result = await createGame(
			{
				match_id: 1,
				scores: [{ player_id: 1, score: 35000 }],
			},
			repo,
		);
		expect(result.match_id).toBe(1);
		expect(result.scores).toHaveLength(1);
	});
});

// ----------------------------------------------------------------
// updateGame
// ----------------------------------------------------------------
describe("updateGame", () => {
	it("ゲームのスコアを更新して返す", async () => {
		const game = makeGameWithScores();
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(game) });
		const result = await updateGame(1, [{ player_id: 1, score: 40000 }], repo);
		expect(result.id).toBe(1);
		expect(repo.update).toHaveBeenCalledWith(1, [
			{ player_id: 1, score: 40000 },
		]);
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updateGame(999, [{ player_id: 1, score: 30000 }], repo),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteGame
// ----------------------------------------------------------------
describe("deleteGame", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteGame(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteGame(999, repo)).rejects.toThrow(NotFoundError);
	});
});
