import { z } from "zod";

/** ブックマーク作成のリクエストボディスキーマ（urlのみ必須） */
export const bookmarkCreateBodySchema = z.object({
	url: z.string().url(),
	// フロントエンドがタグなし時に null を送るケースを許容
	tags: z.array(z.string()).optional().nullable(),
});

/** ブックマーク更新のリクエストボディスキーマ（タイトル編集可） */
export const bookmarkUpdateBodySchema = z.object({
	url: z.string().url(),
	title: z.string().optional().nullable(),
	thumbnail_url: z.string().url().optional().nullable(),
	// フロントエンドがタグなし時に null を送るケースを許容
	tags: z.array(z.string()).optional().nullable(),
});

export type BookmarkCreateInput = z.infer<typeof bookmarkCreateBodySchema>;
export type BookmarkUpdateInput = z.infer<typeof bookmarkUpdateBodySchema>;
