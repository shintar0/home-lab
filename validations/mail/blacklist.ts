import { z } from "zod";

/** ブラックリスト追加のリクエストボディスキーマ */
export const mailBlacklistCreateBodySchema = z.object({
	email: z.string().email("有効なメールアドレスを入力してください"),
	memo: z.string().optional().nullable(),
});

/** ブラックリスト更新のリクエストボディスキーマ */
export const mailBlacklistUpdateBodySchema = z.object({
	email: z.string().email("有効なメールアドレスを入力してください"),
	memo: z.string().optional().nullable(),
});
