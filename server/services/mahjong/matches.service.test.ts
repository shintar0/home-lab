import { describe, expect, it, vi } from "vitest";
import type { GameWithScores, Matches } from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { GamesRepository } from "../../repositories/mahjong/games.repository.js";
import type {
	MatchesRepository,
	MatchGameRow,
	MatchPlayerRow,
	MatchPlayerWithChip,
	MatchScoreRow,
} from "../../repositories/mahjong/matches.repository.js";
import {
	createMatch,
	deleteMatch,
	getMatchById,
	getMatches,
	updateMatch,
} from "./matches.service.js";

/** モック用の対局データを生成するヘルパー */
const makeMatch = (overrides: Partial<Matches> = {}): Matches => ({
	id: 1,
	name: null,
	played_at: new Date("2024-06-01T10:00:00.000Z"),
	location: null,
	match_type: 4,
	game_fee: 0,
	fly_threshold: 30000,
	rate: 50,
	chip_rate: 100,
	uma_type: "10-20",
	bottom_uma: 0,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モック用のスコア付きゲームを生成するヘルパー */
const makeGameWithScores = (
	overrides: Partial<GameWithScores> = {},
): GameWithScores => ({
	id: 1,
	match_id: 1,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	scores: [],
	...overrides,
});

/** モックの MatchesRepository を生成するヘルパー */
const mockMatchesRepo = (
	overrides: Partial<MatchesRepository> = {},
): MatchesRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeMatch()),
	findMatchPlayersByMatchIds: vi.fn().mockResolvedValue([]),
	findGamesByMatchIds: vi.fn().mockResolvedValue([]),
	findScoresByGameIds: vi.fn().mockResolvedValue([]),
	findMatchPlayersByMatchId: vi.fn().mockResolvedValue([]),
	findPlayersByIds: vi.fn().mockResolvedValue([]),
	createWithPlayers: vi.fn().mockResolvedValue(makeMatch()),
	updateWithPlayers: vi.fn().mockResolvedValue(makeMatch()),
	deleteWithRelated: vi.fn().mockResolvedValue(true),
	...overrides,
});

/** モックの GamesRepository を生成するヘルパー */
const mockGamesRepo = (
	overrides: Partial<GamesRepository> = {},
): GamesRepository => ({
	findByMatchId: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeGameWithScores()),
	update: vi.fn().mockResolvedValue(makeGameWithScores()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMatches
// ----------------------------------------------------------------
describe("getMatches", () => {
	it("全対局がない場合は空配列を返す", async () => {
		const matchesRepo = mockMatchesRepo({
			findAll: vi.fn().mockResolvedValue([]),
		});
		const result = await getMatches(matchesRepo);
		expect(result).toEqual([]);
	});

	it("対局一覧をプレーヤー情報・ゲーム数・収支付きで返す", async () => {
		const match = makeMatch({ id: 1 });
		const playerRows: MatchPlayerRow[] = [
			{ match_id: 1, player_id: 1, player_name: "プレーヤー1", chip: 0 },
			{ match_id: 1, player_id: 2, player_name: "プレーヤー2", chip: 0 },
			{ match_id: 1, player_id: 3, player_name: "プレーヤー3", chip: 0 },
			{ match_id: 1, player_id: 4, player_name: "プレーヤー4", chip: 0 },
		];
		const gameRows: MatchGameRow[] = [{ match_id: 1, id: 1 }];
		const scoreRows: MatchScoreRow[] = [
			{ game_id: 1, player_id: 1, score: 35000 },
			{ game_id: 1, player_id: 2, score: 28000 },
			{ game_id: 1, player_id: 3, score: 22000 },
			{ game_id: 1, player_id: 4, score: 15000 },
		];
		const matchesRepo = mockMatchesRepo({
			findAll: vi.fn().mockResolvedValue([match]),
			findMatchPlayersByMatchIds: vi.fn().mockResolvedValue(playerRows),
			findGamesByMatchIds: vi.fn().mockResolvedValue(gameRows),
			findScoresByGameIds: vi.fn().mockResolvedValue(scoreRows),
		});
		const result = await getMatches(matchesRepo);
		expect(result).toHaveLength(1);
		expect(result[0].player_ids).toEqual([1, 2, 3, 4]);
		expect(result[0].game_count).toBe(1);
		expect(result[0].player_balances).toHaveLength(4);
	});
});

// ----------------------------------------------------------------
// getMatchById
// ----------------------------------------------------------------
describe("getMatchById", () => {
	it("対局詳細をプレーヤー・ゲーム全込みで返す", async () => {
		const match = makeMatch({ id: 1 });
		const matchPlayerWithChip: MatchPlayerWithChip[] = [
			{ player_id: 1, chip: 5 },
		];
		const playerRow = {
			id: 1,
			name: "プレーヤー1",
			color: "#FF0000",
			created_at: new Date("2024-01-01T00:00:00.000Z"),
			updated_at: new Date("2024-01-01T00:00:00.000Z"),
		};
		const matchesRepo = mockMatchesRepo({
			findById: vi.fn().mockResolvedValue(match),
			findMatchPlayersByMatchId: vi.fn().mockResolvedValue(matchPlayerWithChip),
			findPlayersByIds: vi.fn().mockResolvedValue([playerRow]),
		});
		const gamesRepo = mockGamesRepo({
			findByMatchId: vi.fn().mockResolvedValue([]),
		});
		const result = await getMatchById(1, matchesRepo, gamesRepo);
		expect(result.id).toBe(1);
		expect(result.players).toHaveLength(1);
		expect(result.players[0].chip).toBe(5);
		expect(result.games).toEqual([]);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const matchesRepo = mockMatchesRepo({
			findById: vi.fn().mockResolvedValue(null),
		});
		const gamesRepo = mockGamesRepo();
		await expect(getMatchById(999, matchesRepo, gamesRepo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// createMatch
// ----------------------------------------------------------------
describe("createMatch", () => {
	it("対局と参加プレーヤーを作成して返す", async () => {
		const match = makeMatch();
		const matchesRepo = mockMatchesRepo({
			createWithPlayers: vi.fn().mockResolvedValue(match),
		});
		const result = await createMatch(
			{
				name: null,
				played_at: new Date("2024-06-01T10:00:00.000Z"),
				location: null,
				match_type: 4,
				game_fee: 0,
				fly_threshold: 30000,
				rate: 50,
				chip_rate: 100,
				uma_type: "10-20",
				bottom_uma: 0,
				player_ids: [1, 2, 3, 4],
				chips: [0, 0, 0, 0],
			},
			matchesRepo,
		);
		expect(result.match_type).toBe(4);
		expect(matchesRepo.createWithPlayers).toHaveBeenCalled();
	});
});

// ----------------------------------------------------------------
// updateMatch
// ----------------------------------------------------------------
describe("updateMatch", () => {
	it("対局と参加プレーヤーを更新して返す", async () => {
		const match = makeMatch({ rate: 100 });
		const matchesRepo = mockMatchesRepo({
			updateWithPlayers: vi.fn().mockResolvedValue(match),
		});
		const result = await updateMatch(
			1,
			{
				name: null,
				played_at: new Date("2024-06-01T10:00:00.000Z"),
				location: null,
				match_type: 4,
				game_fee: 0,
				fly_threshold: 30000,
				rate: 100,
				chip_rate: 100,
				uma_type: "10-20",
				bottom_uma: 0,
				player_ids: [1, 2, 3, 4],
			},
			matchesRepo,
		);
		expect(result.rate).toBe(100);
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const matchesRepo = mockMatchesRepo({
			updateWithPlayers: vi.fn().mockResolvedValue(undefined),
		});
		await expect(
			updateMatch(
				999,
				{
					name: null,
					played_at: new Date(),
					location: null,
					match_type: 4,
					game_fee: 0,
					fly_threshold: 30000,
					rate: 50,
					chip_rate: 100,
					uma_type: "10-20",
					bottom_uma: 0,
					player_ids: [1, 2],
				},
				matchesRepo,
			),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteMatch
// ----------------------------------------------------------------
describe("deleteMatch", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const matchesRepo = mockMatchesRepo({
			deleteWithRelated: vi.fn().mockResolvedValue(true),
		});
		await expect(deleteMatch(1, matchesRepo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const matchesRepo = mockMatchesRepo({
			deleteWithRelated: vi.fn().mockResolvedValue(false),
		});
		await expect(deleteMatch(999, matchesRepo)).rejects.toThrow(NotFoundError);
	});
});
