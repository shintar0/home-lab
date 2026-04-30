import { describe, expect, it, vi } from "vitest";
import type {
	KaraokeArtist,
	KaraokeSituation,
	KaraokeSong,
} from "../../../types/karaoke.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type {
	KaraokeRepository,
	KaraokeSituationRow,
	KaraokeSongRow,
} from "../../repositories/karaoke/karaoke.repository.js";
import {
	createKaraokeSong,
	deleteKaraokeSong,
	getKaraokeSongById,
	getKaraokeSongs,
	updateKaraokeSong,
} from "./karaoke.service.js";

/** モック用のアーティストを生成するヘルパー */
const makeArtist = (overrides: Partial<KaraokeArtist> = {}): KaraokeArtist => ({
	id: 1,
	name: "テストアーティスト",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モック用の曲を生成するヘルパー */
const makeSong = (overrides: Partial<KaraokeSong> = {}): KaraokeSong => ({
	id: 1,
	title: "テスト曲",
	artist_id: 1,
	thumbnail: null,
	difficulty: "normal",
	proficiency: "almost",
	has_sung: true,
	can_sing: true,
	key_shift: 0,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モック用のシチュエーションを生成するヘルパー */
const makeSituation = (
	overrides: Partial<KaraokeSituation> = {},
): KaraokeSituation => ({
	id: 1,
	name: "ドライブ",
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モック用の SongRow（曲 + アーティスト） */
const makeSongRow = (
	songOverrides: Partial<KaraokeSong> = {},
	artistOverrides: Partial<KaraokeArtist> = {},
): KaraokeSongRow => ({
	song: makeSong(songOverrides),
	artist: makeArtist(artistOverrides),
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<KaraokeRepository> = {},
): KaraokeRepository => ({
	findSongs: vi.fn().mockResolvedValue([makeSongRow()]),
	findSituationsBySongIds: vi.fn().mockResolvedValue([]),
	findSongWithArtist: vi.fn().mockResolvedValue(makeSongRow()),
	findSituationsBySongId: vi.fn().mockResolvedValue([]),
	createSong: vi.fn().mockResolvedValue(makeSong()),
	attachSituations: vi.fn().mockResolvedValue(undefined),
	updateSong: vi.fn().mockResolvedValue(makeSong()),
	deleteSong: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getKaraokeSongs
// ----------------------------------------------------------------
describe("getKaraokeSongs", () => {
	it("曲一覧をアーティスト・シチュエーション込みで返す", async () => {
		const situation = makeSituation();
		const situationRows: KaraokeSituationRow[] = [{ song_id: 1, situation }];
		const repo = mockRepo({
			findSongs: vi.fn().mockResolvedValue([makeSongRow()]),
			findSituationsBySongIds: vi.fn().mockResolvedValue(situationRows),
		});
		const result = await getKaraokeSongs({}, repo);
		expect(result).toHaveLength(1);
		expect(result[0].title).toBe("テスト曲");
		expect(result[0].artist.name).toBe("テストアーティスト");
		expect(result[0].situations).toHaveLength(1);
		expect(result[0].situations[0].name).toBe("ドライブ");
	});

	it("曲がない場合は空配列を返す", async () => {
		const repo = mockRepo({ findSongs: vi.fn().mockResolvedValue([]) });
		const result = await getKaraokeSongs({}, repo);
		expect(result).toEqual([]);
	});

	it("シチュエーションがない場合は空配列をセットする", async () => {
		const repo = mockRepo({
			findSituationsBySongIds: vi.fn().mockResolvedValue([]),
		});
		const result = await getKaraokeSongs({}, repo);
		expect(result[0].situations).toEqual([]);
	});
});

// ----------------------------------------------------------------
// getKaraokeSongById
// ----------------------------------------------------------------
describe("getKaraokeSongById", () => {
	it("指定IDの曲をアーティスト・シチュエーション込みで返す", async () => {
		const situation = makeSituation();
		const repo = mockRepo({
			findSongWithArtist: vi.fn().mockResolvedValue(makeSongRow()),
			findSituationsBySongId: vi.fn().mockResolvedValue([situation]),
		});
		const result = await getKaraokeSongById(1, repo);
		expect(result.id).toBe(1);
		expect(result.artist.name).toBe("テストアーティスト");
		expect(result.situations).toHaveLength(1);
	});

	it("存在しないIDの場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			findSongWithArtist: vi.fn().mockResolvedValue(undefined),
		});
		await expect(getKaraokeSongById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createKaraokeSong
// ----------------------------------------------------------------
describe("createKaraokeSong", () => {
	it("曲を作成してシチュエーション付きで返す", async () => {
		const situation = makeSituation();
		const repo = mockRepo({
			createSong: vi.fn().mockResolvedValue(makeSong()),
			attachSituations: vi.fn().mockResolvedValue(undefined),
			findSongWithArtist: vi.fn().mockResolvedValue(makeSongRow()),
			findSituationsBySongId: vi.fn().mockResolvedValue([situation]),
		});
		const result = await createKaraokeSong(
			{
				title: "テスト曲",
				artist_id: 1,
				thumbnail: undefined,
				difficulty: "normal",
				proficiency: "almost",
				has_sung: true,
				can_sing: true,
				key_shift: 0,
				situation_ids: [1],
			},
			repo,
		);
		expect(result.title).toBe("テスト曲");
		expect(repo.attachSituations).toHaveBeenCalledWith(1, [1]);
	});
});

// ----------------------------------------------------------------
// updateKaraokeSong
// ----------------------------------------------------------------
describe("updateKaraokeSong", () => {
	it("曲を更新してシチュエーション付きで返す", async () => {
		const repo = mockRepo({
			updateSong: vi.fn().mockResolvedValue(makeSong({ title: "更新後" })),
			findSongWithArtist: vi
				.fn()
				.mockResolvedValue(makeSongRow({ title: "更新後" })),
			findSituationsBySongId: vi.fn().mockResolvedValue([]),
		});
		const result = await updateKaraokeSong(1, { title: "更新後" }, repo);
		expect(result.title).toBe("更新後");
	});

	it("key_shift を含む更新データが repository に正しく渡される", async () => {
		const repo = mockRepo({
			updateSong: vi.fn().mockResolvedValue(makeSong({ key_shift: 3 })),
			findSongWithArtist: vi
				.fn()
				.mockResolvedValue(makeSongRow({ key_shift: 3 })),
			findSituationsBySongId: vi.fn().mockResolvedValue([]),
		});
		const result = await updateKaraokeSong(1, { key_shift: 3 }, repo);
		expect(repo.updateSong).toHaveBeenCalledWith(1, { key_shift: 3 });
		expect(result.key_shift).toBe(3);
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			updateSong: vi.fn().mockResolvedValue(undefined),
		});
		await expect(updateKaraokeSong(999, { title: "x" }, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteKaraokeSong
// ----------------------------------------------------------------
describe("deleteKaraokeSong", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ deleteSong: vi.fn().mockResolvedValue(true) });
		await expect(deleteKaraokeSong(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ deleteSong: vi.fn().mockResolvedValue(false) });
		await expect(deleteKaraokeSong(999, repo)).rejects.toThrow(NotFoundError);
	});
});
