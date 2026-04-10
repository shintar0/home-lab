import { z } from "zod";

/** 件名フィルター追加のリクエストボディスキーマ */
export const subjectFilterCreateBodySchema = z.object({
	keyword: z.string().min(1, "キーワードを入力してください"),
	memo: z.string().optional().nullable(),
});

/** 件名フィルター更新のリクエストボディスキーマ */
export const subjectFilterUpdateBodySchema = z.object({
	keyword: z.string().min(1, "キーワードを入力してください"),
	memo: z.string().optional().nullable(),
});
