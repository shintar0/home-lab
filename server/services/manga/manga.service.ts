import type {
	Manga,
	MangaDetail,
	MangaWithTags,
} from "../../../types/manga.js";
import type {
	MangaCreateInput,
	MangaUpdateInput,
} from "../../../validations/manga/manga.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { deleteObjects, getPresignedUrl } from "../../lib/r2.js";
import type {
	FindMangasOptions,
	MangaRepository,
} from "../../repositories/manga/manga.repository.js";

/** [一覧取得] 漫画一覧をタグ込みで取得（hidden/super_secret/tag_id でフィルタリング） */
export const getMangas = async (
	options: FindMangasOptions,
	repo: MangaRepository,
): Promise<MangaWithTags[]> => {
	return await repo.findAll(options);
};

/** [1件取得] 漫画を1件取得し、全ページの署名付きURLを生成して返す */
export const getMangaById = async (
	id: number,
	repo: MangaRepository,
): Promise<MangaDetail> => {
	const manga = await repo.findById(id);
	if (!manga) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}

	// ページ番号を3桁ゼロパディングして署名付きURLを並列生成
	const page_urls = await Promise.all(
		Array.from({ length: manga.page_count }, (_, i) => {
			const page = String(i + 1).padStart(3, "0");
			return getPresignedUrl(
				`${manga.r2_prefix}${page}.jpg`,
				undefined,
				process.env.R2_MEDIA_BUCKET,
			);
		}),
	);
	return { ...manga, page_urls };
};

/** [新規作成] 漫画を新規作成 */
export const createManga = async (
	body: MangaCreateInput,
	repo: MangaRepository,
): Promise<MangaWithTags> => {
	return await repo.create(body);
};

/** [更新] 漫画のメタデータを更新 */
export const updateManga = async (
	id: number,
	body: MangaUpdateInput,
	repo: MangaRepository,
): Promise<Manga> => {
	const result = await repo.update(id, body);
	if (!result) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	return result;
};

/** [削除] 漫画をDBから削除し、R2の全ページファイルも即時削除する */
export const deleteManga = async (
	id: number,
	repo: MangaRepository,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	// DB削除後、R2の全ページファイルを一括削除する
	const keys = Array.from({ length: deleted.page_count }, (_, i) => {
		const page = String(i + 1).padStart(3, "0");
		return `${deleted.r2_prefix}${page}.jpg`;
	});
	await deleteObjects(keys, process.env.R2_MEDIA_BUCKET);
};
