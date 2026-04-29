import { describe, expect, it, vi } from "vitest";
import type { Players } from "../../../types/mahjong.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { PlayersRepository } from "../../repositories/mahjong/players.repository.js";
import {
	createPlayer,
	deletePlayer,
	getPlayerById,
	getPlayers,
	updatePlayer,
} from "./players.service.js";

/** モック用のプレーヤーを生成するヘルパー */
const makePlayer = (overrides: Partial<Players> = {}): Players => ({
	id: 1,
	name: "テストプレーヤー",
	color: "#FF0000",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<PlayersRepository> = {},
): PlayersRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makePlayer()),
	create: vi.fn().mockResolvedValue(makePlayer()),
	update: vi.fn().mockResolvedValue(makePlayer()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getPlayers
// ----------------------------------------------------------------
describe("getPlayers", () => {
	it("全プレーヤーの一覧を返す", async () => {
		const player = makePlayer();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([player]) });
		const result = await getPlayers(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テストプレーヤー");
	});

	it("プレーヤーがいない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getPlayers(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getPlayerById
// ----------------------------------------------------------------
describe("getPlayerById", () => {
	it("指定IDのプレーヤーを返す", async () => {
		const player = makePlayer({ id: 1 });
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(player) });
		const result = await getPlayerById(1, repo);
		expect(result.id).toBe(1);
		expect(result.name).toBe("テストプレーヤー");
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getPlayerById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createPlayer
// ----------------------------------------------------------------
describe("createPlayer", () => {
	it("新規作成したプレーヤーを返す", async () => {
		const player = makePlayer({ name: "新しいプレーヤー" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(player) });
		const result = await createPlayer(
			{ name: "新しいプレーヤー", color: "#00FF00" },
			repo,
		);
		expect(result.name).toBe("新しいプレーヤー");
	});
});

// ----------------------------------------------------------------
// updatePlayer
// ----------------------------------------------------------------
describe("updatePlayer", () => {
	it("更新したプレーヤーを返す", async () => {
		const player = makePlayer({ name: "更新後の名前" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(player) });
		const result = await updatePlayer(
			1,
			{ name: "更新後の名前", color: "#0000FF" },
			repo,
		);
		expect(result.name).toBe("更新後の名前");
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(
			updatePlayer(999, { name: "不在", color: "#000000" }, repo),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deletePlayer
// ----------------------------------------------------------------
describe("deletePlayer", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deletePlayer(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deletePlayer(999, repo)).rejects.toThrow(NotFoundError);
	});
});
