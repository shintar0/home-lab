import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MovieTagRepository } from "../../repositories/movie/movieTag.repository.js";
import {
	attachTagToMovie,
	createMovieTag,
	deleteMovieTag,
	detachTagFromMovie,
	getMovieTags,
	getTagsByMovieId,
} from "./movieTag.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のタグ行データ */
const makeTag = (
	overrides: Partial<{
		id: number;
		name: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	name: "テストタグ",
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モック用の動画タグ中間テーブル行データ */
const makeMovieTag = (
	overrides: Partial<{
		id: number;
		movie_id: number;
		tag_id: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	movie_id: 10,
	tag_id: 1,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MovieTagRepository> = {},
): MovieTagRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	create: vi.fn().mockResolvedValue(makeTag()),
	delete: vi.fn().mockResolvedValue(true),
	findByMovieId: vi.fn().mockResolvedValue([]),
	attachToMovie: vi.fn().mockResolvedValue(makeMovieTag()),
	detachFromMovie: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMovieTags
// ----------------------------------------------------------------
describe("getMovieTags", () => {
	it("表示モードに対応するタグ一覧を返す", async () => {
		const tag = makeTag();
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([tag]) });
		const result = await getMovieTags(
			{ hidden: false, superSecret: false },
			repo,
		);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テストタグ");
		expect(repo.findAll).toHaveBeenCalledWith({
			hidden: false,
			superSecret: false,
		});
	});

	it("hidden=true でリポジトリに転送される", async () => {
		const repo = mockRepo();
		await getMovieTags({ hidden: true, superSecret: false }, repo);
		expect(repo.findAll).toHaveBeenCalledWith({
			hidden: true,
			superSecret: false,
		});
	});

	it("空の場合は空配列を返す", async () => {
		const repo = mockRepo();
		const result = await getMovieTags(
			{ hidden: false, superSecret: false },
			repo,
		);
		expect(result).toEqual([]);
	});
});

// ----------------------------------------------------------------
// createMovieTag
// ----------------------------------------------------------------
describe("createMovieTag", () => {
	it("作成されたタグを返す", async () => {
		const tag = makeTag({ name: "新規タグ" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(tag) });
		const result = await createMovieTag("新規タグ", repo);
		expect(result.name).toBe("新規タグ");
		expect(repo.create).toHaveBeenCalledWith("新規タグ");
	});
});

// ----------------------------------------------------------------
// deleteMovieTag
// ----------------------------------------------------------------
describe("deleteMovieTag", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMovieTag(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMovieTag(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// getTagsByMovieId
// ----------------------------------------------------------------
describe("getTagsByMovieId", () => {
	it("指定動画のタグ一覧を返す", async () => {
		const tag = makeTag();
		const repo = mockRepo({ findByMovieId: vi.fn().mockResolvedValue([tag]) });
		const result = await getTagsByMovieId(10, repo);
		expect(result).toHaveLength(1);
		expect(result[0].name).toBe("テストタグ");
		expect(repo.findByMovieId).toHaveBeenCalledWith(10);
	});
});

// ----------------------------------------------------------------
// attachTagToMovie
// ----------------------------------------------------------------
describe("attachTagToMovie", () => {
	it("紐付けレコードを返す", async () => {
		const attachment = makeMovieTag();
		const repo = mockRepo({
			attachToMovie: vi.fn().mockResolvedValue(attachment),
		});
		const result = await attachTagToMovie(10, 1, repo);
		expect(result).toEqual(attachment);
		expect(repo.attachToMovie).toHaveBeenCalledWith(10, 1);
	});
});

// ----------------------------------------------------------------
// detachTagFromMovie
// ----------------------------------------------------------------
describe("detachTagFromMovie", () => {
	it("正常に外せる場合は何も返さない", async () => {
		const repo = mockRepo({ detachFromMovie: vi.fn().mockResolvedValue(true) });
		await expect(detachTagFromMovie(10, 1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			detachFromMovie: vi.fn().mockResolvedValue(false),
		});
		await expect(detachTagFromMovie(10, 999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
