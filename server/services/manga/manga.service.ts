import { and, eq, inArray } from "drizzle-orm";
import { mangaMangaTags, mangas, mangaTags } from "../../../db/schema/manga.js";
import type {
	Manga,
	MangaDetail,
	MangaTag,
	MangaWithTags,
} from "../../../types/manga.js";
import type {
	MangaCreateInput,
	MangaUpdateInput,
} from "../../../validations/manga/manga.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import { deleteObjects, getPresignedUrl } from "../../lib/r2.js";

/**
 * [一覧取得] 漫画一覧をタグ込みで取得（hidden/super_secret/tag_id でフィルタリング）
 * @param hidden true のとき隠し漫画のみ返す
 * @param superSecret true のときスーパーシークレット漫画のみ返す
 * @param tagId 指定時はそのタグが付いた漫画のみ返す
 * @param db Drizzle ORMのDBインスタンス
 * @returns タグ付き漫画の配列
 */
export const getMangas = async (
	hidden: boolean,
	superSecret: boolean,
	db: typeof import("../../db.js").db,
	tagId?: number,
): Promise<MangaWithTags[]> => {
	// super_secret=true の場合はスーパーシークレット漫画のみ、
	// hidden=true の場合は隠し漫画のみ、それ以外は通常漫画
	const visibilityCondition = superSecret
		? eq(mangas.super_secret, true)
		: hidden
			? eq(mangas.hidden, true)
			: and(eq(mangas.hidden, false), eq(mangas.super_secret, false));

	let mangaRows: Manga[];
	if (tagId !== undefined) {
		// タグIDでフィルタリング：manga_tags との INNER JOIN で絞り込む
		const joined = await db
			.selectDistinct({ manga: mangas })
			.from(mangas)
			.innerJoin(
				mangaMangaTags,
				and(
					eq(mangaMangaTags.manga_id, mangas.id),
					eq(mangaMangaTags.tag_id, tagId),
				),
			)
			.where(visibilityCondition)
			.orderBy(mangas.created_at);
		mangaRows = joined.map((r) => r.manga);
	} else {
		mangaRows = await db
			.select()
			.from(mangas)
			.where(visibilityCondition)
			.orderBy(mangas.created_at);
	}

	if (mangaRows.length === 0) {
		return [];
	}

	// 取得した漫画に紐づくタグを一括取得してマージする
	const mangaIds = mangaRows.map((m) => m.id);
	const tagRows = await db
		.select({
			manga_id: mangaMangaTags.manga_id,
			tag: mangaTags,
		})
		.from(mangaMangaTags)
		.innerJoin(mangaTags, eq(mangaMangaTags.tag_id, mangaTags.id))
		.where(inArray(mangaMangaTags.manga_id, mangaIds))
		.orderBy(mangaTags.name);

	// manga_id をキーにタグをグループ化する
	const tagsByMangaId = new Map<number, MangaTag[]>();
	for (const row of tagRows) {
		const list = tagsByMangaId.get(row.manga_id) ?? [];
		list.push(row.tag);
		tagsByMangaId.set(row.manga_id, list);
	}

	return mangaRows.map((m) => ({
		...m,
		tags: tagsByMangaId.get(m.id) ?? [],
	}));
};

/**
 * [1件取得] 漫画を1件取得し、全ページの署名付きURLを生成して返す
 * @param id 漫画ID
 * @param db Drizzle ORMのDBインスタンス
 * @returns 漫画詳細（page_urlsを含む）
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const getMangaById = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<MangaDetail> => {
	const rows = await db.select().from(mangas).where(eq(mangas.id, id));
	if (rows.length === 0) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	const manga = rows[0];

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

/**
 * [新規作成] 漫画を新規作成
 * @param body リクエストボディ（tag_idsが含まれる場合はタグも紐付ける）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 作成された漫画（タグ情報含む）
 */
export const createManga = async (
	body: MangaCreateInput,
	db: typeof import("../../db.js").db,
): Promise<MangaWithTags> => {
	const result = await db
		.insert(mangas)
		.values({
			title: body.title,
			r2_prefix: body.r2_prefix,
			page_count: body.page_count,
			hidden: body.hidden ?? false,
			super_secret: body.super_secret ?? false,
			author_id: body.author_id ?? null,
			circle_id: body.circle_id ?? null,
			book_id: body.book_id ?? null,
		})
		.returning();
	const manga = result[0];

	// 指定されたタグを漫画に紐付ける
	if (body.tag_ids.length > 0) {
		await db
			.insert(mangaMangaTags)
			.values(
				body.tag_ids.map((tagId) => ({ manga_id: manga.id, tag_id: tagId })),
			);
	}

	// 紐付けたタグを取得して返す
	const tags =
		body.tag_ids.length > 0
			? await db
					.select({ tag: mangaTags })
					.from(mangaMangaTags)
					.innerJoin(mangaTags, eq(mangaMangaTags.tag_id, mangaTags.id))
					.where(eq(mangaMangaTags.manga_id, manga.id))
					.orderBy(mangaTags.name)
					.then((rows) => rows.map((r) => r.tag))
			: [];

	return { ...manga, tags };
};

/**
 * [更新] 漫画のメタデータを更新
 * @param id 漫画ID
 * @param body リクエストボディ
 * @param db Drizzle ORMのDBインスタンス
 * @returns 更新された漫画
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const updateManga = async (
	id: number,
	body: MangaUpdateInput,
	db: typeof import("../../db.js").db,
): Promise<Manga> => {
	const result = await db
		.update(mangas)
		.set({ ...body, updated_at: new Date() })
		.where(eq(mangas.id, id))
		.returning();
	if (result.length === 0) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	return result[0];
};

/**
 * [削除] 漫画をDBから削除し、R2の全ページファイルも即時削除する
 * @param id 漫画ID
 * @param db Drizzle ORMのDBインスタンス
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const deleteManga = async (
	id: number,
	db: typeof import("../../db.js").db,
): Promise<void> => {
	const result = await db.delete(mangas).where(eq(mangas.id, id)).returning();
	if (result.length === 0) {
		throw new NotFoundError(`Manga with ID ${id} not found.`);
	}
	const { r2_prefix, page_count } = result[0];
	// DB削除後、R2の全ページファイルを一括削除する
	const keys = Array.from({ length: page_count }, (_, i) => {
		const page = String(i + 1).padStart(3, "0");
		return `${r2_prefix}${page}.jpg`;
	});
	await deleteObjects(keys, process.env.R2_MEDIA_BUCKET);
};
