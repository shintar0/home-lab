import { describe, expect, it, vi } from "vitest";
import type {
	KaraokeSituation,
	KaraokeSongSituation,
} from "../../../types/karaoke.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { KaraokeSituationRepository } from "../../repositories/karaoke/karaokeSituation.repository.js";
import {
	attachSituationToSong,
	createKaraokeSituation,
	deleteKaraokeSituation,
	detachSituationFromSong,
	getKaraokeSituations,
	getSituationsBySongId,
} from "./karaokeSituation.service.js";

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

/** モック用の SongSituation を生成するヘルパー */
const makeSongSituation = (
	overrides: Partial<KaraokeSongSituation> = {},
): KaraokeSongSituation => ({
	id: 1,
	song_id: 1,
	situation_id: 1,
	created_at: new Date("2024-01-01T00:00:00.000Z"),
	updated_at: new Date("2024-01-01T00:00:00.000Z"),
	...overrides,
});

/** モックの Repository を生成するヘルパー */
const mockRepo = (
	overrides: Partial<KaraokeSituationRepository> = {},
): KaraokeSituationRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeSituation()),
	delete: vi.fn().mockResolvedValue(true),
	findBySongId: vi.fn().mockResolvedValue([]),
	attachToSong: vi.fn().mockResolvedValue(makeSongSituation()),
	detachFromSong: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getKaraokeSituations
// ----------------------------------------------------------------
describe("getKaraokeSituations", () => {
	it("全シチュエーションの一覧を返す", async () => {
		const situation = makeSituation();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([situation]) });
		const result = await getKaraokeSituations(repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("ドライブ");
	});

	it("シチュエーションがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getKaraokeSituations(repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createKaraokeSituation
// ----------------------------------------------------------------
describe("createKaraokeSituation", () => {
	it("新規作成したシチュエーションを返す", async () => {
		const situation = makeSituation({ name: "カラオケ" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(situation) });
		const result = await createKaraokeSituation("カラオケ", repo);
		expect(result.name).toBe("カラオケ");
		expect(repo.create).toHaveBeenCalledWith("カラオケ");
	});
});

// ----------------------------------------------------------------
// deleteKaraokeSituation
// ----------------------------------------------------------------
describe("deleteKaraokeSituation", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteKaraokeSituation(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteKaraokeSituation(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// getSituationsBySongId
// ----------------------------------------------------------------
describe("getSituationsBySongId", () => {
	it("指定曲IDのシチュエーション一覧を返す", async () => {
		const situation = makeSituation();
		const repo = mockRepo({
			findBySongId: vi.fn().mockResolvedValue([situation]),
		});
		const result = await getSituationsBySongId(1, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("ドライブ");
		expect(repo.findBySongId).toHaveBeenCalledWith(1);
	});

	it("曲に紐づくシチュエーションがない場合は空配列を返す", async () => {
		const repo = mockRepo({ findBySongId: vi.fn().mockResolvedValue([]) });
		const result = await getSituationsBySongId(999, repo);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// attachSituationToSong
// ----------------------------------------------------------------
describe("attachSituationToSong", () => {
	it("曲にシチュエーションを紐付けて SongSituation を返す", async () => {
		const songSituation = makeSongSituation({ song_id: 1, situation_id: 2 });
		const repo = mockRepo({
			attachToSong: vi.fn().mockResolvedValue(songSituation),
		});
		const result = await attachSituationToSong(1, 2, repo);
		expect(result.song_id).toBe(1);
		expect(result.situation_id).toBe(2);
		expect(repo.attachToSong).toHaveBeenCalledWith(1, 2);
	});
});

// ----------------------------------------------------------------
// detachSituationFromSong
// ----------------------------------------------------------------
describe("detachSituationFromSong", () => {
	it("正常に紐付けを外せる場合は何も返さない", async () => {
		const repo = mockRepo({ detachFromSong: vi.fn().mockResolvedValue(true) });
		await expect(
			detachSituationFromSong(1, 1, repo),
		).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			detachFromSong: vi.fn().mockResolvedValue(false),
		});
		await expect(detachSituationFromSong(1, 999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
