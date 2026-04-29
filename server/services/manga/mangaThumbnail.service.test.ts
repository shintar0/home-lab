import { describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MangaThumbnailRepository } from "../../repositories/manga/mangaThumbnail.repository.js";

// 外部ライブラリをモック（R2アクセス・画像処理なし）
vi.mock("../../lib/r2.js", () => ({
	getObjectAsBuffer: vi.fn().mockResolvedValue(Buffer.from("fake-image")),
}));

vi.mock("sharp", () => ({
	default: vi.fn(() => ({
		resize: vi.fn().mockReturnThis(),
		webp: vi.fn().mockReturnThis(),
		toBuffer: vi.fn().mockResolvedValue(Buffer.from("fake-webp")),
	})),
}));

import {
	deleteMangaThumbnail,
	getMangaThumbnail,
	upsertMangaThumbnail,
} from "./mangaThumbnail.service.js";

const now = new Date("2024-01-01T00:00:00.000Z");

/** モック用のサムネイル行データ */
const makeThumbnail = (
	overrides: Partial<{
		id: number;
		manga_id: number;
		thumbnail: string;
		source_page: number;
		created_at: Date;
		updated_at: Date;
	}> = {},
) => ({
	id: 1,
	manga_id: 1,
	thumbnail: "data:image/webp;base64,fake",
	source_page: 1,
	created_at: now,
	updated_at: now,
	...overrides,
});

/** モック用の漫画行データ（r2_prefix 取得用） */
const makeManga = () => ({
	id: 1,
	title: "テスト漫画",
	r2_prefix: "manga/uuid-001/",
	page_count: 10,
	hidden: false,
	super_secret: false,
	author_id: null,
	circle_id: null,
	book_id: null,
	created_at: now,
	updated_at: now,
});

/** モックリポジトリを生成するヘルパー */
const mockRepo = (
	overrides: Partial<MangaThumbnailRepository> = {},
): MangaThumbnailRepository => ({
	findByMangaId: vi.fn().mockResolvedValue(makeThumbnail()),
	findMangaById: vi.fn().mockResolvedValue(makeManga()),
	upsert: vi.fn().mockResolvedValue(makeThumbnail()),
	delete: vi.fn().mockResolvedValue(true),
	...overrides,
});

// ----------------------------------------------------------------
// getMangaThumbnail
// ----------------------------------------------------------------
describe("getMangaThumbnail", () => {
	it("サムネイルが存在する場合はそれを返す", async () => {
		const thumb = makeThumbnail();
		const repo = mockRepo({ findByMangaId: vi.fn().mockResolvedValue(thumb) });
		const result = await getMangaThumbnail(1, repo);
		expect(result.thumbnail).toBe("data:image/webp;base64,fake");
	});

	it("サムネイルが存在しない場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findByMangaId: vi.fn().mockResolvedValue(null) });
		await expect(getMangaThumbnail(999, repo)).rejects.toThrow(NotFoundError);
	});
});

// ----------------------------------------------------------------
// upsertMangaThumbnail
// ----------------------------------------------------------------
describe("upsertMangaThumbnail", () => {
	it("漫画が存在する場合はサムネイルをupsertして返す", async () => {
		const thumb = makeThumbnail({ source_page: 3 });
		const repo = mockRepo({
			findMangaById: vi.fn().mockResolvedValue(makeManga()),
			upsert: vi.fn().mockResolvedValue(thumb),
		});
		const result = await upsertMangaThumbnail(1, 3, repo);
		expect(result.source_page).toBe(3);
	});

	it("漫画が存在しない場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ findMangaById: vi.fn().mockResolvedValue(null) });
		await expect(upsertMangaThumbnail(999, 1, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});

// ----------------------------------------------------------------
// deleteMangaThumbnail
// ----------------------------------------------------------------
describe("deleteMangaThumbnail", () => {
	it("正常に削除できる場合は何も返さない", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(true) });
		await expect(deleteMangaThumbnail(1, repo)).resolves.toBeUndefined();
	});

	it("Repository が false を返した場合は NotFoundError をスロー", async () => {
		const repo = mockRepo({ delete: vi.fn().mockResolvedValue(false) });
		await expect(deleteMangaThumbnail(999, repo)).rejects.toThrow(
			NotFoundError,
		);
	});
});
