import { z } from "zod";

/** パスキー登録完了リクエストのバリデーション */
export const registerFinishSchema = z.object({
	// WebAuthn の登録レスポンス（ブラウザが生成）
	response: z.object({}).passthrough(),
	// デバイス識別名
	name: z.string().min(1).max(50).optional(),
});

/** パスキー認証完了リクエストのバリデーション */
export const verifyFinishSchema = z.object({
	// WebAuthn の認証レスポンス（ブラウザが生成）
	response: z.object({}).passthrough(),
});

/** パスキー削除リクエストのバリデーション */
export const deletePasskeySchema = z.object({
	id: z.number().int().positive(),
});

/** 初回パスキー登録開始リクエストのバリデーション（管理者コード付き） */
export const beginInitialRegisterSchema = z.object({
	// 4桁の管理者番号
	adminCode: z.string().length(4),
});
