import { and, eq, inArray } from "drizzle-orm";
import { mangaMangaTags, mangas, mangaTags } from "../../../db/schema/manga.js";
import type { Manga, MangaTag, MangaWithTags } from "../../../types/manga.js";
import type {
	MangaCreateInput,
	MangaUpdateInput,
} from "../../../validations/manga/manga.js";

type DbType = typeof import("../../db.js").db;

/** findAll の引数型 */
export type FindMangasOptions = {
	hidden: boolean;
	superSecret: boolean;
	tagId?: number;
};

/** Repository インターフェース */
export interface MangaRepository {
	findAll(options: FindMangasOptions): Promise<MangaWithTags[]>;
	findById(id: number): Promise<Manga | undefined>;
	create(body: MangaCreateInput): Promise<MangaWithTags>;
	update(id: number, body: MangaUpdateInput): Promise<Manga | undefined>;
	delete(id: number): Promise<Manga | undefined>;
}

/** DrizzleORM を使った Repository の実装 */
export const createMangaRepository = (db: DbType): MangaRepository => ({
	findAll: async ({ hidden, superSecret, tagId }) => {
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
	},

	findById: async (id) => {
		const rows = await db.select().from(mangas).where(eq(mangas.id, id));
		return rows[0] ?? undefined;
	},

	create: async (body) => {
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
	},

	update: async (id, body) => {
		const result = await db
			.update(mangas)
			.set({ ...body, updated_at: new Date() })
			.where(eq(mangas.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db.delete(mangas).where(eq(mangas.id, id)).returning();
		return result[0] ?? undefined;
	},
});
