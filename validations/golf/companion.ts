import { z } from "zod";

/** 同伴者作成・更新のリクエストボディスキーマ */
export const companionBodySchema = z.object({
	name: z.string().min(1).max(100),
	// data:image/webp;base64,... 形式のbase64 WebP画像（省略可）
	icon: z.string().nullable().optional(),
});

/** companionIdパスパラメータスキーマ */
export const companionIdParamSchema = z.object({
	companionId: z.coerce.number().int().positive(),
});

/** id（ラウンドID）とcompanionIdの複合パスパラメータスキーマ */
export const idAndCompanionIdParamSchema = z.object({
	id: z.coerce.number().int().positive(),
	companionId: z.coerce.number().int().positive(),
});

/** ラウンドに同伴者を紐付けるリクエストボディスキーマ */
export const companionAttachBodySchema = z.object({
	companion_id: z.number().int().positive(),
});

export type CompanionBodyInput = z.infer<typeof companionBodySchema>;
export type CompanionAttachInput = z.infer<typeof companionAttachBodySchema>;
