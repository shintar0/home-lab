import { eq } from "drizzle-orm";
import { settings } from "../../../db/schema/common.js";
import type { Settings } from "../../../types/common.js";

type DbType = typeof import("../../db.js").db;

export interface SettingsRepository {
	findAll(): Promise<Settings[]>;
	findByKey(key: string): Promise<Settings | null>;
	upsert(
		setting: Omit<Settings, "created_at" | "updated_at">,
	): Promise<Settings>;
}

export const createSettingsRepository = (db: DbType): SettingsRepository => ({
	findAll: async () => {
		return db.select().from(settings);
	},

	findByKey: async (key) => {
		const result = await db
			.select()
			.from(settings)
			.where(eq(settings.key, key))
			.limit(1);
		return result[0] ?? null;
	},

	upsert: async (setting) => {
		const result = await db
			.insert(settings)
			.values(setting)
			.onConflictDoUpdate({
				target: settings.key,
				set: {
					value: setting.value,
					updated_at: new Date(),
				},
			})
			.returning();
		return result[0];
	},
});
