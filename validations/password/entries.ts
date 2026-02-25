import { z } from "zod";

/** ソーシャルログインのプロバイダー選択肢 */
const socialProviderSchema = z.enum([
	"google",
	"apple",
	"github",
	"twitter",
	"facebook",
	"line",
	"microsoft",
	"yahoo",
]);

/** ID/PW 方式の credential スキーマ */
const idPwCredentialSchema = z.object({
	loginType: z.literal("id_pw"),
	loginId: z.string().min(1),
	password: z.string().min(1),
});

/** ソーシャルログイン方式の credential スキーマ */
const socialCredentialSchema = z.object({
	loginType: z.literal("social"),
	provider: socialProviderSchema,
	linkedAccount: z.string().optional(),
});

/** その他方式の credential スキーマ */
const otherCredentialSchema = z.object({
	loginType: z.literal("other"),
	description: z.string().min(1),
});

/** POST / PUT のリクエストボディスキーマ */
export const passwordEntryBodySchema = z.object({
	serviceName: z.string().min(1),
	// 空文字はundefinedとして扱う
	url: z
		.string()
		.url()
		.optional()
		.or(z.literal("").transform(() => undefined)),
	credential: z.discriminatedUnion("loginType", [
		idPwCredentialSchema,
		socialCredentialSchema,
		otherCredentialSchema,
	]),
	memo: z
		.string()
		.optional()
		.transform((v) => (v === "" ? undefined : v)),
});

/** GET クエリパラメータスキーマ */
export const passwordEntryQuerySchema = z.object({
	q: z.string().optional(),
	loginType: z.enum(["id_pw", "social", "other"]).optional(),
});

export type PasswordEntryBody = z.infer<typeof passwordEntryBodySchema>;
