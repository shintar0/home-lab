import { describe, expect, it, vi } from "vitest";
import type { KaraokeArtist } from "../../../types/karaoke.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { KaraokeArtistRepository } from "../../repositories/karaoke/karaokeArtist.repository.js";
import {
	createKaraokeArtist,
	deleteKaraokeArtist,
	getKaraokeArtists,
} from "./karaokeArtist.service.js";

/** モック用のアーティストを生成するヘルパー */
const makeArtist = (overrides: Partial<KaraokeArtist> = {}): KaraokeArtist => ({
	id: 1,
	name: "テストアーティスト",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<KaraokeArtistRepository> = {},
): KaraokeArtistRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeArtist()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getKaraokeArtists
// ----------------------------------------------------------------
describe("getKaraokeArtists", () => {
	it("全アーティストの一覧を返す", async () => {
		const artist = makeArtist();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([artist]) });
		const result = await getKaraokeArtists(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テストアーティスト");
	});

	it("アーティストがいない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getKaraokeArtists(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createKaraokeArtist
// ----------------------------------------------------------------
describe("createKaraokeArtist", () => {
	it("新規作成したアーティストを返す", async () => {
		const artist = makeArtist({ name: "新しいアーティスト" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(artist) });
		const result = await createKaraokeArtist("新しいアーティスト", repo);
		expect(result.name).toBe("新しいアーティスト");
		expect(repo.create).toHaveBeenCalledWith("新しいアーティスト");
	});
});

// ----------------------------------------------------------------
// deleteKaraokeArtist
// ----------------------------------------------------------------
describe("deleteKaraokeArtist", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteKaraokeArtist(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteKaraokeArtist(999, repo)).rejects.toThrow(NotFoundError);
	});
});
