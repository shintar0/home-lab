import { z } from "zod";

export const spotGenreSchema = z.enum([
	"restaurant",
	"shopping",
	"leisure",
	"accommodation",
	"other",
]);

/** スポット作成・更新のリクエストボディスキーマ */
export const spotBodySchema = z.object({
	name: z.string().min(1),
	genre: spotGenreSchema,
	// フロントエンドがタグなし時に null を送るケースを許容
	tags: z.array(z.string()).optional().nullable(),
	lat: z.number().optional().nullable(),
	lng: z.number().optional().nullable(),
	address: z.string().optional().nullable(),
	url: z
		.string()
		.url()
		.optional()
		.nullable()
		.or(z.literal("").transform(() => null)),
	memo: z.string().optional().nullable(),
	visited: z.boolean().default(false),
	visited_date: z.string().date().optional().nullable(),
	rating: z.number().int().min(1).max(5).optional().nullable(),
});

/** スポット一覧取得のクエリパラメータスキーマ */
export const spotQuerySchema = z.object({
	genre: spotGenreSchema.optional(),
	visited: z
		.string()
		.optional()
		.transform((v) => {
			if (v === "true") return true;
			if (v === "false") return false;
			return undefined;
		}),
});

export type SpotBodyInput = z.infer<typeof spotBodySchema>;
export type SpotQueryInput = z.infer<typeof spotQuerySchema>;
