import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MovieThumbnailRepository } from "../../repositories/movie/movieThumbnail.repository.js";

// 外部ライブラリをモック（R2アクセス・ffmpeg・画像処理なし）
vi.mock("../../lib/r2.js", () => ({
	getInternalPresignedUrl: vi
		.fn()
		.mockResolvedValue("https://r2-internal.example.com/movie.mp4"),
}));

vi.mock("sharp", () => ({
	default: vi.fn(() => ({
		resize: vi.fn().mockReturnThis(),
		webp: vi.fn().mockReturnThis(),
		toBuffer: vi.fn().mockResolvedValue(Buffer.from("fake-webp")),
	})),
}));

// execFile をコールバック即時解決でモック（promisify 経由で使われる）
vi.mock("node:child_process", () => ({
	execFile: vi.fn(
		(
			_cmd: string,
			_args: string[],
			callback: (err: null, stdout: string, stderr: string) => void,
		) => {
			callback(null, "", "");
		},
	),
}));

// 一時ファイル削除をモック（実ファイルを作らないため）
vi.mock("node:fs/promises", () => ({
	unlink: vi.fn().mockResolvedValue(undefined),
}));

import {
	deleteMovieThumbnail,
	getMovieThumbnail,
	upsertMovieThumbnail,
} from "./movieThumbnail.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のサムネイル行データ */
const makeThumbnail = (
	overrides: Partial<{
		id: number;
		movie_id: number;
		thumbnail: string;
		source_sec: number;
		crop_position: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	movie_id: 1,
	thumbnail: "data:image/webp;base64,fake",
	source_sec: 5.0,
	crop_position: "pillarbox",
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モック用の動画行データ（r2_key 取得用） */
const makeMovie = () => ({
	id: 1,
	title: "テスト動画",
	r2_key: "movie/test.mp4",
	duration_sec: 120,
	hidden: false,
	super_secret: false,
	created_at: now,
	updated_at: now,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MovieThumbnailRepository> = {},
): MovieThumbnailRepository => ({
	findByMovieId: vi.fn().mockResolvedValue(makeThumbnail()),
	findMovieById: vi.fn().mockResolvedValue(makeMovie()),
	upsert: vi.fn().mockResolvedValue(makeThumbnail()),
	deleteByMovieId: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMovieThumbnail
// ----------------------------------------------------------------
describe("getMovieThumbnail", () => {
	it("サムネイルが存在する場合はそれを返す", async () => {
		const thumb = makeThumbnail();
		const repo = mockRepo({ findByMovieId: vi.fn().mockResolvedValue(thumb) });
		const result = await getMovieThumbnail(1, repo);
		expect(result.thumbnail).toBe("data:image/webp;base64,fake");
	});

	it("サムネイルが存在しない場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			findByMovieId: vi.fn().mockResolvedValue(undefined),
		});
		await expect(getMovieThumbnail(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// upsertMovieThumbnail
// ----------------------------------------------------------------
describe("upsertMovieThumbnail", () => {
	it("動画が存在する場合はサムネイルをupsertして返す", async () => {
		const thumb = makeThumbnail({ source_sec: 10.5 });
		const repo = mockRepo({
			findMovieById: vi.fn().mockResolvedValue(makeMovie()),
			upsert: vi.fn().mockResolvedValue(thumb),
		});
		const result = await upsertMovieThumbnail(1, 10.5, "letterbox", repo);
		expect(result.source_sec).toBe(10.5);
	});

	it("動画が存在しない場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			findMovieById: vi.fn().mockResolvedValue(undefined),
		});
		await expect(
			upsertMovieThumbnail(999, 5, "pillarbox", repo),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteMovieThumbnail
// ----------------------------------------------------------------
describe("deleteMovieThumbnail", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ deleteByMovieId: vi.fn().mockResolvedValue(true) });
		await expect(deleteMovieThumbnail(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({
			deleteByMovieId: vi.fn().mockResolvedValue(false),
		});
		await expect(deleteMovieThumbnail(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
