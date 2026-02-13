import { z } from "zod";

export const idParamSchema = z.object({
	id: z.coerce.number().int().positive(),
});

/**
 * 期間絞り込み用パラメータスキーマ
 * @default start_date: 1970-01-01
 * @default end_date: 現在日付
 */
export const dateFilterParamsSchema = z.object({
	start_date: z.coerce.date().default(new Date(0)),
	end_date: z.coerce.date().default(new Date()),
});
