import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MovieRepository } from "../../repositories/movie/movie.repository.js";

// R2 ライブラリをモック（DB接続・実通信なし）
vi.mock("../../lib/r2.js", () => ({
	getPresignedUrl: vi
		.fn()
		.mockResolvedValue("https://r2.example.com/movie.mp4"),
	deleteObject: vi.fn().mockResolvedValue(undefined),
}));

import {
	createMovie,
	deleteMovie,
	getMovieById,
	getMovies,
	updateMovie,
} from "./movie.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用の動画行データ */
const makeMovie = (
	overrides: Partial<{
		id: number;
		title: string;
		r2_key: string;
		duration_sec: number | null;
		hidden: boolean;
		super_secret: boolean;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	title: "テスト動画",
	r2_key: "movie/test.mp4",
	duration_sec: 120,
	hidden: false,
	super_secret: false,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** タグ付き動画データ */
const makeMovieWithTags = (overrides = {}) => ({
	...makeMovie(overrides),
	tags: [],
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MovieRepository> = {},
): MovieRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findTagsByMovieIds: vi.fn().mockResolvedValue([]),
	findById: vi.fn().mockResolvedValue(makeMovie()),
	create: vi.fn().mockResolvedValue(makeMovie()),
	attachTags: vi.fn().mockResolvedValue(undefined),
	findTagsByMovieId: vi.fn().mockResolvedValue([]),
	update: vi.fn().mockResolvedValue(makeMovie()),
	delete: vi.fn().mockResolvedValue(makeMovie()),
	...overrides,
});

// ----------------------------------------------------------------
// getMovies
// ----------------------------------------------------------------
describe("getMovies", () => {
	it("タグ付き動画一覧を返す", async () => {
		const movie = makeMovie();
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([movie]),
			findTagsByMovieIds: vi.fn().mockResolvedValue([]),
		});
		const result = await getMovies({ hidden: false, superSecret: false }, repo);
		expect(result).toHaveLength(1);
		expect(result[0].title).toBe("テスト動画");
		expect(result[0].tags).toEqual([]);
	});

	it("動画が0件の場合は空配列を返す（findTagsByMovieIds を呼ばない）", async () => {
		const repo = mockRepo({ findAll: vi.fn().mockResolvedValue([]) });
		const result = await getMovies({ hidden: false, superSecret: false }, repo);
		expect(result).toEqual([]);
		expect(repo.findTagsByMovieIds).not.toHaveBeenCalled();
	});

	it("タグがある場合は動画にマージされる", async () => {
		const movie = makeMovie({ id: 5 });
		const tag = {
			id: 10,
			name: "アクション",
			created_at: now,
			updated_at: now,
		};
		const repo = mockRepo({
			findAll: vi.fn().mockResolvedValue([movie]),
			findTagsByMovieIds: vi.fn().mockResolvedValue([{ movie_id: 5, tag }]),
		});
		const result = await getMovies({ hidden: false, superSecret: false }, repo);
		expect(result[0].tags).toHaveLength(1);
		expect(result[0].tags[0].name).toBe("アクション");
	});
});

// ----------------------------------------------------------------
// getMovieById
// ----------------------------------------------------------------
describe("getMovieById", () => {
	it("動画が見つかった場合は play_url を含む詳細を返す", async () => {
		const movie = makeMovie();
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(movie) });
		const result = await getMovieById(1, repo);
		expect(result.title).toBe("テスト動画");
		expect(result.play_url).toBe("https://r2.example.com/movie.mp4");
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findById: vi.fn().mockResolvedValue(undefined) });
		await expect(getMovieById(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// createMovie
// ----------------------------------------------------------------
describe("createMovie", () => {
	it("タグなしで動画を作成して返す", async () => {
		const movie = makeMovie({ title: "新規動画" });
		const repo = mockRepo({ create: vi.fn().mockResolvedValue(movie) });
		const result = await createMovie(
			{
				title: "新規動画",
				r2_key: "movie/new.mp4",
				hidden: false,
				super_secret: false,
				tag_ids: [],
			},
			repo,
		);
		expect(result.title).toBe("新規動画");
		expect(result.tags).toEqual([]);
		// tag_ids が空の場合は findTagsByMovieId を呼ばない
		expect(repo.findTagsByMovieId).not.toHaveBeenCalled();
	});

	it("タグあり（tag_ids）で作成した場合は findTagsByMovieId を呼ぶ", async () => {
		const movie = makeMovie();
		const tag = { id: 2, name: "タグ", created_at: now, updated_at: now };
		const repo = mockRepo({
			create: vi.fn().mockResolvedValue(movie),
			findTagsByMovieId: vi.fn().mockResolvedValue([tag]),
		});
		const result = await createMovie(
			{
				title: "タグ付き動画",
				r2_key: "movie/tagged.mp4",
				hidden: false,
				super_secret: false,
				tag_ids: [2],
			},
			repo,
		);
		expect(repo.attachTags).toHaveBeenCalledWith(movie.id, [2]);
		expect(result.tags).toHaveLength(1);
	});
});

// ----------------------------------------------------------------
// updateMovie
// ----------------------------------------------------------------
describe("updateMovie", () => {
	it("更新された動画を返す", async () => {
		const movie = makeMovie({ title: "更新動画" });
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(movie) });
		const result = await updateMovie(1, { title: "更新動画" }, repo);
		expect(result.title).toBe("更新動画");
		expect(repo.update).toHaveBeenCalledWith(1, { title: "更新動画" });
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ update: vi.fn().mockResolvedValue(undefined) });
		await expect(updateMovie(999, { title: "x" }, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteMovie
// ----------------------------------------------------------------
describe("deleteMovie", () => {
	it("正常に削除できる場合は何も返さない（R2ファイルも削除）", async () => {
		const movie = makeMovie({ r2_key: "movie/delete.mp4" });
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(movie) });
		await expect(deleteMovie(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が undefined を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(undefined) });
		await expect(deleteMovie(999, repo)).rejects.toThrow(NotFoundError);
	});
});
