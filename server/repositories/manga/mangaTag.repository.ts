import { and, eq } from "drizzle-orm";
import { mangaMangaTags, mangas, mangaTags } from "../../../db/schema/manga.js";
import type { MangaMangaTag, MangaTag } from "../../../types/manga.js";

type DbType = typeof import("../../db.js").db;

export interface MangaTagRepository {
	findByVisibility(
		hidden: boolean,
		superSecret: boolean,
	): Promise<MangaTag[]>;
	create(name: string): Promise<MangaTag>;
	delete(id: number): Promise<boolean>;
	findTagsByMangaId(mangaId: number): Promise<MangaTag[]>;
	findAttachment(
		mangaId: number,
		tagId: number,
	): Promise<MangaMangaTag | null>;
	attachTag(mangaId: number, tagId: number): Promise<MangaMangaTag>;
	detachTag(mangaId: number, tagId: number): Promise<boolean>;
}

export const createMangaTagRepository = (db: DbType): MangaTagRepository => ({
	findByVisibility: async (hidden, superSecret) => {
		const visibilityCondition = superSecret
			? eq(mangas.super_secret, true)
			: hidden
				? eq(mangas.hidden, true)
				: and(eq(mangas.hidden, false), eq(mangas.super_secret, false));

		const rows = await db
			.selectDistinct({ tag: mangaTags })
			.from(mangaTags)
			.innerJoin(mangaMangaTags, eq(mangaMangaTags.tag_id, mangaTags.id))
			.innerJoin(mangas, eq(mangaMangaTags.manga_id, mangas.id))
			.where(visibilityCondition)
			.orderBy(mangaTags.name);
		return rows.map((r) => r.tag);
	},

	create: async (name) => {
		const result = await db.insert(mangaTags).values({ name }).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(mangaTags)
			.where(eq(mangaTags.id, id))
			.returning();
		return result.length > 0;
	},

	findTagsByMangaId: async (mangaId) => {
		const rows = await db
			.select({ tag: mangaTags })
			.from(mangaMangaTags)
			.innerJoin(mangaTags, eq(mangaMangaTags.tag_id, mangaTags.id))
			.where(eq(mangaMangaTags.manga_id, mangaId))
			.orderBy(mangaTags.name);
		return rows.map((r) => r.tag);
	},

	findAttachment: async (mangaId, tagId) => {
		const result = await db
			.select()
			.from(mangaMangaTags)
			.where(
				and(
					eq(mangaMangaTags.manga_id, mangaId),
					eq(mangaMangaTags.tag_id, tagId),
				),
			)
			.limit(1);
		return result[0] ?? null;
	},

	attachTag: async (mangaId, tagId) => {
		const result = await db
			.insert(mangaMangaTags)
			.values({ manga_id: mangaId, tag_id: tagId })
			.returning();
		return result[0];
	},

	detachTag: async (mangaId, tagId) => {
		const result = await db
			.delete(mangaMangaTags)
			.where(
				and(
					eq(mangaMangaTags.manga_id, mangaId),
					eq(mangaMangaTags.tag_id, tagId),
				),
			)
			.returning();
		return result.length > 0;
	},
});
