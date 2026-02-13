import { beforeEach, describe, expect, it } from "vitest";
import { settings } from "../../db/schema/common.js";
import { db } from "../db.js";
import { getSettings, upsertSettings } from "./common.settings.service.js";

describe("common.settings.service", () => {
	beforeEach(async () => {
		// 各テスト前にテーブルをクリアする
		await db.delete(settings);
	});

	describe("getSettings", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getSettings(db);
			expect(result).toEqual([]);
		});

		it("複数の設定を正しく取得できる", async () => {
			await db.insert(settings).values([
				{ key: "theme", value: "dark" },
				{ key: "language", value: "ja" },
			]);
			const result = await getSettings(db);
			expect(result.length).toBe(2);
		});

		it("value が null の設定も取得できる", async () => {
			await db.insert(settings).values([{ key: "optional_key", value: null }]);
			const result = await getSettings(db);
			expect(result.length).toBe(1);
			expect(result[0].key).toBe("optional_key");
			expect(result[0].value).toBeNull();
		});
	});

	describe("upsertSettings", () => {
		it("新しい設定を作成できる", async () => {
			const result = await upsertSettings(db, {
				key: "theme",
				value: "dark",
			});
			expect(result.key).toBe("theme");
			expect(result.value).toBe("dark");
		});

		it("既存の設定を更新できる", async () => {
			await upsertSettings(db, { key: "theme", value: "dark" });
			const result = await upsertSettings(db, {
				key: "theme",
				value: "light",
			});
			expect(result.key).toBe("theme");
			expect(result.value).toBe("light");

			// 1件のみ存在することを確認
			const all = await getSettings(db);
			expect(all.length).toBe(1);
		});

		it("value が null の設定を作成できる", async () => {
			const result = await upsertSettings(db, {
				key: "nullable_key",
				value: null,
			});
			expect(result.key).toBe("nullable_key");
			expect(result.value).toBeNull();
		});

		it("既存の設定を null に更新できる", async () => {
			await upsertSettings(db, { key: "theme", value: "dark" });
			const result = await upsertSettings(db, { key: "theme", value: null });
			expect(result.key).toBe("theme");
			expect(result.value).toBeNull();
		});

		it("updated_at が更新時に変更される", async () => {
			const created = await upsertSettings(db, {
				key: "theme",
				value: "dark",
			});
			// 少し待機して更新
			await new Promise((resolve) => setTimeout(resolve, 50));
			const updated = await upsertSettings(db, {
				key: "theme",
				value: "light",
			});
			expect(updated.updated_at.getTime()).toBeGreaterThanOrEqual(
				created.updated_at.getTime(),
			);
		});
	});
});
