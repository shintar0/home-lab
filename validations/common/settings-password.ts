import { z } from "zod";

/** 設定パスワード設定リクエストのバリデーション */
export const settingsPasswordSetupSchema = z.object({
	password: z.string().min(4, "パスワードは 4 文字以上で入力してください"),
});

/** 設定パスワード検証リクエストのバリデーション */
export const settingsPasswordVerifySchema = z.object({
	password: z.string().min(1, "パスワードを入力してください"),
});
