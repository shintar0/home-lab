import { z } from "zod";

/** 動画登録のリクエストボディスキーマ */
export const movieCreateBodySchema = z.object({
	title: z.string().min(1),
	// R2上のファイルパス（例: movie/12345.mp4）
	r2_key: z.string().min(1),
	// 動画の長さ（秒）省略可
	duration_sec: z.number().int().positive().optional().nullable(),
	// サムネイル画像のR2キー（省略可）
	thumbnail_key: z.string().optional().nullable(),
	// 隠しフラグ（認証後のみ表示、デフォルト: false）
	hidden: z.boolean().optional().default(false),
	// スーパーシークレットフラグ（専用暗証番号での認証後のみ表示、デフォルト: false）
	super_secret: z.boolean().optional().default(false),
});

/** 動画更新のリクエストボディスキーマ */
export const movieUpdateBodySchema = z.object({
	title: z.string().min(1).optional(),
	r2_key: z.string().min(1).optional(),
	duration_sec: z.number().int().positive().optional().nullable(),
	thumbnail_key: z.string().optional().nullable(),
	hidden: z.boolean().optional(),
	super_secret: z.boolean().optional(),
});

/** 動画一覧取得のクエリパラメータスキーマ */
export const movieQuerySchema = z.object({
	// hidden=true のとき隠し動画のみ返す（デフォルト: false）
	hidden: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	// super_secret=true のときスーパーシークレット動画のみ返す（デフォルト: false）
	super_secret: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	// tag_id=X のとき指定タグが付いた動画のみ返す
	tag_id: z
		.string()
		.optional()
		.transform((v) => (v ? Number(v) : undefined)),
});

export type MovieCreateInput = z.infer<typeof movieCreateBodySchema>;
export type MovieUpdateInput = z.infer<typeof movieUpdateBodySchema>;
export type MovieQueryInput = z.infer<typeof movieQuerySchema>;

/** 動画アップロード用署名付きURL発行のリクエストボディスキーマ */
export const moviePresignBodySchema = z.object({
	// R2上のファイルパス（例: movie/uuid.mp4）
	r2_key: z.string().min(1),
});

export type MoviePresignInput = z.infer<typeof moviePresignBodySchema>;
