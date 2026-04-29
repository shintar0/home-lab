import { and, eq, inArray } from "drizzle-orm";
import {
	bookmarkBookmarkTags,
	bookmarks,
	bookmarkTags,
} from "../../../db/schema/bookmark.js";
import type { Bookmark, BookmarkTag } from "../../../types/bookmark.js";

type DbType = typeof import("../../db.js").db;

/** ブックマーク一覧取得の引数型 */
export type FindAllBookmarksOptions = {
	hidden: boolean;
	tagId?: number;
};

/** ブックマーク作成の引数型 */
export type CreateBookmarkValues = {
	url: string;
	title: string | null;
	thumbnail_url: string | null;
	hidden: boolean;
};

/** ブックマーク更新の引数型 */
export type UpdateBookmarkValues = {
	url: string;
	title: string | null;
	thumbnail_url: string | null;
	hidden?: boolean;
};

/** タグ付きブックマーク行の型（複数IDに紐づくタグのマップ取得用） */
export type TagRowWithBookmarkId = {
	bookmark_id: number;
	tag: BookmarkTag;
};

/** Repository インターフェース */
export interface BookmarksRepository {
	/** [一覧取得] hidden フラグと tagId でフィルタリングしてブックマーク一覧を取得 */
	findAll(options: FindAllBookmarksOptions): Promise<Bookmark[]>;
	/** [1件取得] IDでブックマークを1件取得 */
	findById(id: number): Promise<Bookmark | undefined>;
	/** [新規作成] ブックマークを作成 */
	create(values: CreateBookmarkValues): Promise<Bookmark>;
	/** [更新] ブックマークを更新 */
	update(
		id: number,
		values: UpdateBookmarkValues,
	): Promise<Bookmark | undefined>;
	/** [削除] ブックマークを削除 */
	delete(id: number): Promise<boolean>;
	/** [タグ一括追加] ブックマークに複数タグを一括追加（重複は無視） */
	addTags(bookmarkId: number, tagIds: number[]): Promise<void>;
	/** [タグ全削除] ブックマークのタグを全削除 */
	deleteTags(bookmarkId: number): Promise<void>;
	/** [タグ全置換用タグ追加] ブックマークのタグを一括追加（全置換の後半処理） */
	insertTags(bookmarkId: number, tagIds: number[]): Promise<void>;
	/** [タグ一括取得] 複数ブックマークIDに紐づくタグを一括取得してマップで返す */
	findTagsByBookmarkIds(
		bookmarkIds: number[],
	): Promise<Map<number, BookmarkTag[]>>;
}

/** DrizzleORM を使った Repository の実装 */
export const createBookmarksRepository = (db: DbType): BookmarksRepository => ({
	findAll: async ({ hidden, tagId }) => {
		if (tagId !== undefined) {
			// タグIDでフィルタリング：bookmark_bookmark_tags との INNER JOIN で絞り込む
			const joined = await db
				.selectDistinct({ bookmark: bookmarks })
				.from(bookmarks)
				.innerJoin(
					bookmarkBookmarkTags,
					and(
						eq(bookmarkBookmarkTags.bookmark_id, bookmarks.id),
						eq(bookmarkBookmarkTags.tag_id, tagId),
					),
				)
				.where(eq(bookmarks.hidden, hidden))
				.orderBy(bookmarks.created_at);
			return joined.map((r) => r.bookmark);
		}
		return await db
			.select()
			.from(bookmarks)
			.where(eq(bookmarks.hidden, hidden))
			.orderBy(bookmarks.created_at);
	},

	findById: async (id) => {
		const rows = await db.select().from(bookmarks).where(eq(bookmarks.id, id));
		return rows[0] ?? undefined;
	},

	create: async (values) => {
		const [bookmark] = await db.insert(bookmarks).values(values).returning();
		return bookmark;
	},

	update: async (id, values) => {
		const result = await db
			.update(bookmarks)
			.set({
				url: values.url,
				title: values.title,
				thumbnail_url: values.thumbnail_url,
				...(values.hidden !== undefined ? { hidden: values.hidden } : {}),
				updated_at: new Date(),
			})
			.where(eq(bookmarks.id, id))
			.returning();
		return result[0] ?? undefined;
	},

	delete: async (id) => {
		const result = await db
			.delete(bookmarks)
			.where(eq(bookmarks.id, id))
			.returning({ id: bookmarks.id });
		return result.length > 0;
	},

	addTags: async (bookmarkId, tagIds) => {
		if (tagIds.length === 0) return;
		await db
			.insert(bookmarkBookmarkTags)
			.values(
				tagIds.map((tagId) => ({ bookmark_id: bookmarkId, tag_id: tagId })),
			)
			.onConflictDoNothing();
	},

	deleteTags: async (bookmarkId) => {
		await db
			.delete(bookmarkBookmarkTags)
			.where(eq(bookmarkBookmarkTags.bookmark_id, bookmarkId));
	},

	insertTags: async (bookmarkId, tagIds) => {
		if (tagIds.length === 0) return;
		await db
			.insert(bookmarkBookmarkTags)
			.values(
				tagIds.map((tagId) => ({ bookmark_id: bookmarkId, tag_id: tagId })),
			);
	},

	findTagsByBookmarkIds: async (bookmarkIds) => {
		if (bookmarkIds.length === 0) return new Map();
		const tagRows = await db
			.select({
				bookmark_id: bookmarkBookmarkTags.bookmark_id,
				tag: bookmarkTags,
			})
			.from(bookmarkBookmarkTags)
			.innerJoin(bookmarkTags, eq(bookmarkBookmarkTags.tag_id, bookmarkTags.id))
			.where(inArray(bookmarkBookmarkTags.bookmark_id, bookmarkIds))
			.orderBy(bookmarkTags.name);

		const map = new Map<number, BookmarkTag[]>();
		for (const row of tagRows) {
			const list = map.get(row.bookmark_id) ?? [];
			list.push(row.tag);
			map.set(row.bookmark_id, list);
		}
		return map;
	},
});
