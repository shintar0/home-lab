import { and, eq, inArray } from "drizzle-orm";
import {
	bookmarkBookmarkTags,
	bookmarks,
	bookmarkTags,
} from "../../../db/schema/bookmark.js";
import type {
	BookmarkBookmarkTag,
	BookmarkTag,
} from "../../../types/bookmark.js";

type DbType = typeof import("../../db.js").db;

export interface BookmarkTagRepository {
	findByHidden(hidden: boolean): Promise<BookmarkTag[]>;
	create(name: string): Promise<BookmarkTag>;
	delete(id: number): Promise<boolean>;
	bookmarkExists(bookmarkId: number): Promise<boolean>;
	findTagsByBookmarkId(bookmarkId: number): Promise<BookmarkTag[]>;
	findAttachment(
		bookmarkId: number,
		tagId: number,
	): Promise<BookmarkBookmarkTag | null>;
	attachTag(bookmarkId: number, tagId: number): Promise<BookmarkBookmarkTag>;
	detachTag(bookmarkId: number, tagId: number): Promise<boolean>;
	deleteTagsByBookmarkId(bookmarkId: number): Promise<void>;
	attachTags(
		bookmarkId: number,
		tagIds: number[],
	): Promise<void>;
	findTagsByBookmarkIds(
		bookmarkIds: number[],
	): Promise<{ bookmark_id: number; tag: BookmarkTag }[]>;
}

export const createBookmarkTagRepository = (
	db: DbType,
): BookmarkTagRepository => ({
	findByHidden: async (hidden) => {
		const rows = await db
			.selectDistinct({ tag: bookmarkTags })
			.from(bookmarkTags)
			.innerJoin(
				bookmarkBookmarkTags,
				eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id),
			)
			.innerJoin(
				bookmarks,
				eq(bookmarkBookmarkTags.bookmark_id, bookmarks.id),
			)
			.where(eq(bookmarks.hidden, hidden))
			.orderBy(bookmarkTags.name);
		return rows.map((r) => r.tag);
	},

	create: async (name) => {
		const result = await db.insert(bookmarkTags).values({ name }).returning();
		return result[0];
	},

	delete: async (id) => {
		const result = await db
			.delete(bookmarkTags)
			.where(eq(bookmarkTags.id, id))
			.returning();
		return result.length > 0;
	},

	bookmarkExists: async (bookmarkId) => {
		const result = await db
			.select({ id: bookmarks.id })
			.from(bookmarks)
			.where(eq(bookmarks.id, bookmarkId))
			.limit(1);
		return result.length > 0;
	},

	findTagsByBookmarkId: async (bookmarkId) => {
		const rows = await db
			.select({ tag: bookmarkTags })
			.from(bookmarkBookmarkTags)
			.innerJoin(
				bookmarkTags,
				eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id),
			)
			.where(eq(bookmarkBookmarkTags.bookmark_id, bookmarkId))
			.orderBy(bookmarkTags.name);
		return rows.map((r) => r.tag);
	},

	findAttachment: async (bookmarkId, tagId) => {
		const result = await db
			.select()
			.from(bookmarkBookmarkTags)
			.where(
				and(
					eq(bookmarkBookmarkTags.bookmark_id, bookmarkId),
					eq(bookmarkBookmarkTags.tag_id, tagId),
				),
			)
			.limit(1);
		return result[0] ?? null;
	},

	attachTag: async (bookmarkId, tagId) => {
		const result = await db
			.insert(bookmarkBookmarkTags)
			.values({ bookmark_id: bookmarkId, tag_id: tagId })
			.returning();
		return result[0];
	},

	detachTag: async (bookmarkId, tagId) => {
		const result = await db
			.delete(bookmarkBookmarkTags)
			.where(
				and(
					eq(bookmarkBookmarkTags.bookmark_id, bookmarkId),
					eq(bookmarkBookmarkTags.tag_id, tagId),
				),
			)
			.returning();
		return result.length > 0;
	},

	deleteTagsByBookmarkId: async (bookmarkId) => {
		await db
			.delete(bookmarkBookmarkTags)
			.where(eq(bookmarkBookmarkTags.bookmark_id, bookmarkId));
	},

	attachTags: async (bookmarkId, tagIds) => {
		if (tagIds.length === 0) return;
		await db
			.insert(bookmarkBookmarkTags)
			.values(tagIds.map((tagId) => ({ bookmark_id: bookmarkId, tag_id: tagId })));
	},

	findTagsByBookmarkIds: async (bookmarkIds) => {
		if (bookmarkIds.length === 0) return [];
		return await db
			.select({
				bookmark_id: bookmarkBookmarkTags.bookmark_id,
				tag: bookmarkTags,
			})
			.from(bookmarkBookmarkTags)
			.innerJoin(
				bookmarkTags,
				eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id),
			)
			.where(inArray(bookmarkBookmarkTags.bookmark_id, bookmarkIds))
			.orderBy(bookmarkTags.name);
	},
});
