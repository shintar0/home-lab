import { describe, expect, it, vi } from "vitest";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import {
	isSettingsPasswordConfigured,
	isSuperSecretPasswordConfigured,
	SUPER_SECRET_HASH_KEY,
	SUPER_SECRET_SALT_KEY,
	setupSettingsPassword,
	setupSuperSecretPassword,
	verifySettingsPassword,
	verifySuperSecretPassword,
} from "./settings-password.service.js";

/** インメモリストアを持つ SettingsRepository モックを生成する */
const createInMemoryRepo = (): SettingsRepository => {
	/** key -> value の簡易インメモリストア */
	const store = new Map<string, string>();

	return {
		findAll: vi.fn().mockResolvedValue([]),
		findByKey: vi.fn().mockImplementation(async (key: string) => {
			const value = store.get(key);
			if (value === undefined) return null;
			return { key, value, created_at: new Date(), updated_at: new Date() };
		}),
		upsert: vi
			.fn()
			.mockImplementation(
				async ({ key, value }: { key: string; value: string }) => {
					store.set(key, value);
					return { key, value, created_at: new Date(), updated_at: new Date() };
				},
			),
	};
};

/** 固定値を返すシンプルな SettingsRepository モック */
const mockRepo = (
	overrides: Partial<SettingsRepository> = {},
): SettingsRepository => ({
	findAll: vi.fn().mockResolvedValue([]),
	findByKey: vi.fn().mockResolvedValue(null),
	upsert: vi.fn().mockResolvedValue({
		key: "k",
		value: "v",
		created_at: new Date(),
		updated_at: new Date(),
	}),
	...overrides,
});

// ----------------------------------------------------------------
// setupSettingsPassword / isSettingsPasswordConfigured
// ----------------------------------------------------------------
describe("setupSettingsPassword / isSettingsPasswordConfigured", () => {
	it("パスワード設定後は isSettingsPasswordConfigured が true を返す", async () => {
		const repo = createInMemoryRepo();
		// 設定前は false
		const before = await isSettingsPasswordConfigured(repo);
		expect(before).toBe(false);

		// パスワードを設定する
		await setupSettingsPassword(repo, "mysecret");

		// 設定後は true
		const after = await isSettingsPasswordConfigured(repo);
		expect(after).toBe(true);
	});

	it("パスワード未設定時は isSettingsPasswordConfigured が false を返す", async () => {
		const repo = mockRepo({ findByKey: vi.fn().mockResolvedValue(null) });
		const result = await isSettingsPasswordConfigured(repo);
		expect(result).toBe(false);
	});

	it("setupSettingsPassword は salt と hash の2回 upsert を呼ぶ", async () => {
		const repo = mockRepo();
		await setupSettingsPassword(repo, "password123");
		expect(repo.upsert).toHaveBeenCalledTimes(2);
	});
});

// ----------------------------------------------------------------
// verifySettingsPassword
// ----------------------------------------------------------------
describe("verifySettingsPassword", () => {
	it("正しいパスワードは true を返す", async () => {
		const repo = createInMemoryRepo();
		await setupSettingsPassword(repo, "correct-password");
		const result = await verifySettingsPassword(repo, "correct-password");
		expect(result).toBe(true);
	});

	it("誤ったパスワードは false を返す", async () => {
		const repo = createInMemoryRepo();
		await setupSettingsPassword(repo, "correct-password");
		const result = await verifySettingsPassword(repo, "wrong-password");
		expect(result).toBe(false);
	});

	it("salt または hash が未設定の場合は false を返す", async () => {
		const repo = mockRepo({ findByKey: vi.fn().mockResolvedValue(null) });
		const result = await verifySettingsPassword(repo, "any-password");
		expect(result).toBe(false);
	});
});

// ----------------------------------------------------------------
// setupSuperSecretPassword / isSuperSecretPasswordConfigured
// ----------------------------------------------------------------
describe("setupSuperSecretPassword / isSuperSecretPasswordConfigured", () => {
	it("スーパーシークレットパスワード設定後は isSuperSecretPasswordConfigured が true を返す", async () => {
		const repo = createInMemoryRepo();
		const before = await isSuperSecretPasswordConfigured(repo);
		expect(before).toBe(false);

		await setupSuperSecretPassword(repo, "supersecret");

		const after = await isSuperSecretPasswordConfigured(repo);
		expect(after).toBe(true);
	});

	it("setupSuperSecretPassword は SUPER_SECRET キーで salt/hash を保存する", async () => {
		const repo = mockRepo();
		await setupSuperSecretPassword(repo, "supersecret");
		// SUPER_SECRET_SALT_KEY と SUPER_SECRET_HASH_KEY の2回呼ばれる
		expect(repo.upsert).toHaveBeenCalledTimes(2);
		const calls = (repo.upsert as ReturnType<typeof vi.fn>).mock.calls.map(
			(c) => c[0].key,
		);
		expect(calls).toContain(SUPER_SECRET_SALT_KEY);
		expect(calls).toContain(SUPER_SECRET_HASH_KEY);
	});
});

// ----------------------------------------------------------------
// verifySuperSecretPassword
// ----------------------------------------------------------------
describe("verifySuperSecretPassword", () => {
	it("正しいパスワードは true を返す", async () => {
		const repo = createInMemoryRepo();
		await setupSuperSecretPassword(repo, "super-correct");
		const result = await verifySuperSecretPassword(repo, "super-correct");
		expect(result).toBe(true);
	});

	it("誤ったパスワードは false を返す", async () => {
		const repo = createInMemoryRepo();
		await setupSuperSecretPassword(repo, "super-correct");
		const result = await verifySuperSecretPassword(repo, "super-wrong");
		expect(result).toBe(false);
	});
});
