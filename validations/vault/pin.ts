import { z } from "zod";

/** PIN 設定リクエストのバリデーション */
export const pinSetupSchema = z.object({
	// 4〜8 桁の数字
	pin: z.string().regex(/^\d{4,8}$/, "PIN は 4〜8 桁の数字で入力してください"),
});

/** PIN 検証リクエストのバリデーション */
export const pinVerifySchema = z.object({
	pin: z.string().regex(/^\d{4,8}$/, "PIN は 4〜8 桁の数字で入力してください"),
});
