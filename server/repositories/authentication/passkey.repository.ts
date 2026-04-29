import { eq } from "drizzle-orm";
import { authChallenges, passkeys } from "../../../db/schema/authentication.js";
import { settings } from "../../../db/schema/common.js";

type Passkeys = typeof passkeys.$inferSelect;
type Db = typeof import("../../db.js").db;

/**
 * パスキー関連の永続化層インターフェース
 * - Service 層からはこちらを経由して DB 操作を行う
 */
export interface PasskeyRepository {
	getAllPasskeys(): Promise<Passkeys[]>;
	saveChallenge(
		key: "registration" | "authentication",
		value: string,
	): Promise<void>;
	consumeChallenge(
		key: "registration" | "authentication",
	): Promise<string | null>;
	insertPasskey(values: {
		credential_id: string;
		public_key: string;
		counter: number;
		name: string;
	}): Promise<void>;
	findPasskeyByCredentialId(id: string): Promise<Passkeys | undefined>;
	updateCounter(credentialId: string, newCounter: number): Promise<void>;
	passkeyExists(): Promise<boolean>;
	getAdminCode(): Promise<string | undefined>;
	listPasskeys(): Promise<{ id: number; name: string; createdAt: Date }[]>;
	removePasskey(id: number): Promise<void>;
}

export const createPasskeyRepository = (db: Db): PasskeyRepository => ({
	getAllPasskeys: async () => db.select().from(passkeys),

	saveChallenge: async (key, value) => {
		const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
		await db
			.insert(authChallenges)
			.values({ key, value, expires_at: expiresAt })
			.onConflictDoUpdate({
				target: authChallenges.key,
				set: { value, expires_at: expiresAt },
			});
	},

	consumeChallenge: async (key) => {
		const [row] = await db
			.select()
			.from(authChallenges)
			.where(eq(authChallenges.key, key));
		if (!row) return null;
		if (row.expires_at < new Date()) {
			await db.delete(authChallenges).where(eq(authChallenges.key, key));
			return null;
		}
		await db.delete(authChallenges).where(eq(authChallenges.key, key));
		return row.value;
	},

	insertPasskey: async (values) => {
		await db.insert(passkeys).values(values);
	},

	findPasskeyByCredentialId: async (id) => {
		const result = await db
			.select()
			.from(passkeys)
			.where(eq(passkeys.credential_id, id))
			.limit(1);
		return result[0];
	},

	updateCounter: async (credentialId, newCounter) => {
		await db
			.update(passkeys)
			.set({ counter: newCounter })
			.where(eq(passkeys.credential_id, credentialId));
	},

	passkeyExists: async () => {
		const rows = await db.select({ id: passkeys.id }).from(passkeys).limit(1);
		return rows.length > 0;
	},

	getAdminCode: async () => {
		const [row] = await db
			.select({ value: settings.value })
			.from(settings)
			.where(eq(settings.key, "admin_code"));
		return row?.value ?? undefined;
	},

	listPasskeys: async () => {
		return db
			.select({
				id: passkeys.id,
				name: passkeys.name,
				createdAt: passkeys.created_at,
			})
			.from(passkeys);
	},

	removePasskey: async (id) => {
		await db.delete(passkeys).where(eq(passkeys.id, id));
	},
});
