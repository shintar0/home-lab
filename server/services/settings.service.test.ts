import { beforeEach, describe, expect, it, Mock, vi } from "vitest";
import { db } from "../db.js";
import { getSettings, updateSettings } from "./settings.service.js";

vi.mock("../db.js", () => ({
	db: {
		select: vi.fn(),
		insert: vi.fn(),
		delete: vi.fn(),
	},
}));

describe("settings.service", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("getSettings", () => {
		it("空のテーブルから空のオブジェクトを取得できる", async () => {
			// Arrange
			const mockFrom = vi.fn().mockResolvedValue([]);
			(db.select as Mock).mockReturnValue({ from: mockFrom });

			// Act
			const result = await getSettings();

			// Assert
			expect(result).toEqual({});
			expect(db.select).toHaveBeenCalled();
			expect(mockFrom).toHaveBeenCalled();
		});

		it("複数の設定を正しく取得できる", async () => {
			// Arrange
			const mockData = [
				{
					id: 1,
					key: "app_name",
					value: "My App",
					created_at: new Date(),
					updated_at: new Date(),
				},
				{
					id: 2,
					key: "theme",
					value: "dark",
					created_at: new Date(),
					updated_at: new Date(),
				},
			];
			const mockFrom = vi.fn().mockResolvedValue(mockData);
			(db.select as Mock).mockReturnValue({ from: mockFrom });

			// Act
			const result = await getSettings();

			// Assert
			expect(result).toEqual({
				app_name: "My App",
				theme: "dark",
			});
		});

		it("valueがnullの場合、空文字列として取得できる", async () => {
			// Arrange
			const mockData = [
				{
					id: 1,
					key: "empty_setting",
					value: null,
					created_at: new Date(),
					updated_at: new Date(),
				},
			];
			const mockFrom = vi.fn().mockResolvedValue(mockData);
			(db.select as Mock).mockReturnValue({ from: mockFrom });

			// Act
			const result = await getSettings();

			// Assert
			expect(result).toEqual({
				empty_setting: "",
			});
		});
	});

	describe("updateSettings", () => {
		it("新しい設定を挿入できる", async () => {
			// Arrange
			const mockOnConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
			const mockValues = vi.fn().mockReturnValue({
				onConflictDoUpdate: mockOnConflictDoUpdate,
			});
			(db.insert as Mock).mockReturnValue({ values: mockValues });

			// Act
			await updateSettings({ app_name: "My App" });

			// Assert
			expect(db.insert).toHaveBeenCalled();
			expect(mockValues).toHaveBeenCalledWith({
				key: "app_name",
				value: "My App",
			});
			expect(mockOnConflictDoUpdate).toHaveBeenCalled();
		});

		it("複数の設定を更新できる", async () => {
			// Arrange
			const mockOnConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
			const mockValues = vi.fn().mockReturnValue({
				onConflictDoUpdate: mockOnConflictDoUpdate,
			});
			(db.insert as Mock).mockReturnValue({ values: mockValues });

			// Act
			await updateSettings({
				app_name: "My App",
				theme: "dark",
			});

			// Assert
			expect(db.insert).toHaveBeenCalledTimes(2);
			expect(mockValues).toHaveBeenCalledWith({
				key: "app_name",
				value: "My App",
			});
			expect(mockValues).toHaveBeenCalledWith({
				key: "theme",
				value: "dark",
			});
		});

		it("空のオブジェクトを渡しても何も起こらない", async () => {
			// Act
			await updateSettings({});

			// Assert
			expect(db.insert).not.toHaveBeenCalled();
		});
	});
});
