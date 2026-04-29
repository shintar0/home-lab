import { asc, eq } from "drizzle-orm";
import { mailBlacklist } from "../../../db/schema/mail.js";
import type { MailBlacklist } from "../../../types/mail.js";

type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface MailBlacklistRepository {
	findAll(): Promise<MailBlacklist[]>;
	findAllEmails(): Promise<string[]>;
	create(values: {
		email: string;
		memo?: string | null;
	}): Promise<MailBlacklist>;
	update(
		id: number,
		values: { email: string; memo?: string | null },
	): Promise<MailBlacklist | null>;
	delete(id: number): Promise<boolean>;
}

/** DrizzleORM を使った Repository の実装 */
export const createMailBlacklistRepository = (
	db: DbType,
): MailBlacklistRepository => ({
	/** [一覧取得] ブラックリスト一覧を作成日昇順で取得する */
	findAll: async () => {
		return await db
			.select()
			.from(mailBlacklist)
			.orderBy(asc(mailBlacklist.created_at));
	},

	/** [メールアドレス一覧取得] ブロック判定用にemailのみ取得する */
	findAllEmails: async () => {
		const rows = await db
			.select({ email: mailBlacklist.email })
			.from(mailBlacklist);
		return rows.map((r) => r.email);
	},

	/** [登録] ブラックリストにメールアドレスを追加する */
	create: async (values) => {
		const [inserted] = await db
			.insert(mailBlacklist)
			.values({ email: values.email, memo: values.memo ?? null })
			.returning();
		return inserted;
	},

	/** [更新] ブラックリストのエントリを更新する */
	update: async (id, values) => {
		const [updated] = await db
			.update(mailBlacklist)
			.set({
				email: values.email,
				memo: values.memo ?? null,
				updated_at: new Date(),
			})
			.where(eq(mailBlacklist.id, id))
			.returning();
		return updated ?? null;
	},

	/** [削除] ブラックリストからエントリを削除する */
	delete: async (id) => {
		const [deleted] = await db
			.delete(mailBlacklist)
			.where(eq(mailBlacklist.id, id))
			.returning();
		return !!deleted;
	},
});
