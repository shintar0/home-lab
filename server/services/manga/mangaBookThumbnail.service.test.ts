import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaBookThumbnailRepository } from "../../repositories/manga/mangaBookThumbnail.repository.js";
import {
	deleteMangaBookThumbnail,
	getMangaBookThumbnail,
	upsertMangaBookThumbnail,
} from "./mangaBookThumbnail.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のサムネイル行データ */
const makeThumbnail = (
	overrides: Partial<{
		id: number;
		book_id: number;
		thumbnail: string;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	book_id: 1,
	thumbnail: "data:image/webp;base64,fake",
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MangaBookThumbnailRepository> = {},
): MangaBookThumbnailRepository => ({
	findByBookId: vi.fn().mockResolvedValue(null),
	bookExists: vi.fn().mockResolvedValue(true),
	upsert: vi.fn().mockResolvedValue(makeThumbnail()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMangaBookThumbnail
// ----------------------------------------------------------------
describe("getMangaBookThumbnail", () => {
	it("サムネイルが存在する場合はそれを返す", async () => {
		const thumb = makeThumbnail();
		const repo = mockRepo({ findByBookId: vi.fn().mockResolvedValue(thumb) });
		const result = await getMangaBookThumbnail(1, repo);
		expect(result).not.toBeNull();
		expect(result?.thumbnail).toBe("data:image/webp;base64,fake");
	});

	it("サムネイルが未登録の場合は null を返す", async () => {
		const repo = mockRepo({ findByBookId: vi.fn().mockResolvedValue(null) });
		const result = await getMangaBookThumbnail(1, repo);
		expect(result).toBeNull();
	});
});

// ----------------------------------------------------------------
// upsertMangaBookThumbnail
// ----------------------------------------------------------------
describe("upsertMangaBookThumbnail", () => {
	it("単行本が存在する場合はサムネイルをupsertして返す", async () => {
		const thumb = makeThumbnail({ thumbnail: "data:image/webp;base64,new" });
		const repo = mockRepo({
			bookExists: vi.fn().mockResolvedValue(true),
			upsert: vi.fn().mockResolvedValue(thumb),
		});
		const result = await upsertMangaBookThumbnail(
			1,
			{ thumbnail: "data:image/webp;base64,new" },
			repo,
		);
		expect(result.thumbnail).toBe("data:image/webp;base64,new");
		expect(repo.upsert).toHaveBeenCalledWith(1, "data:image/webp;base64,new");
	});

	it("単行本が存在しない場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ bookExists: vi.fn().mockResolvedValue(false) });
		await expect(
			upsertMangaBookThumbnail(
				999,
				{ thumbnail: "data:image/webp;base64,x" },
				repo,
			),
		).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// deleteMangaBookThumbnail
// ----------------------------------------------------------------
describe("deleteMangaBookThumbnail", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMangaBookThumbnail(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMangaBookThumbnail(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
