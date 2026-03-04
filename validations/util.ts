import { z } from "zod";

export const idParamSchema = z.object({
	id: z.coerce.number().int().positive(),
});

export const idOptionalParamSchema = z.object({
	id: z.coerce
		.number()
		.int()
		.positive()
		.optional()
		.transform((v) => v ?? null),
});

/**
 * 現在日時をJST基準のYYYY-MM-DD形式文字列で返す。
 * toISOString()はUTCを返すため、Intl.DateTimeFormatで明示的にJSTへ変換する。
 */
const toJSTDateString = (): string =>
	new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(
		new Date(),
	);

/**
 * 期間絞り込み用パラメータスキーマ
 * @default start_date: 1970-01-01
 * @default end_date: 現在日付（JST基準）
 */
export const dateFilterParamsSchema = z.object({
	start_date: z.string().default("1970-01-01"),
	end_date: z.string().default(() => toJSTDateString()),
});

/**
 * 期間絞り込み用パラメータスキーマ（年・月）
 * @default start_year: 1970
 * @default start_month: 1
 * @default end_year: 現在の年
 * @default end_month: 現在の月
 */
export const yearMonthFilterParamsSchema = z.object({
	start_year: z.coerce
		.number()
		.int()
		.min(1970)
		.default(new Date(0).getFullYear()),
	start_month: z.coerce.number().int().min(1).max(12).default(1),
	end_year: z.coerce.number().int().min(1970).default(new Date().getFullYear()),
	end_month: z.coerce
		.number()
		.int()
		.min(1)
		.max(12)
		.default(new Date().getMonth() + 1),
});
