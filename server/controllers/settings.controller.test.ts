import type { Request, Response } from "express";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { get, update } from "./settings.controller.js";

vi.mock("../services/settings.service.js", () => ({
	getSettings: vi.fn(),
	updateSettings: vi.fn(),
}));

vi.mock("../logger.js", () => ({
	default: {
		error: vi.fn(),
		info: vi.fn(),
		warn: vi.fn(),
		debug: vi.fn(),
	},
}));

import logger from "../logger.js";
import * as settingsService from "../services/settings.service.js";

describe("settings.controller", () => {
	let mockRequest: Partial<Request>;
	let mockResponse: Partial<Response>;
	let jsonMock: Mock;
	let statusMock: Mock;

	beforeEach(() => {
		// モックをクリア
		vi.clearAllMocks();

		// Responseモックのセットアップ
		jsonMock = vi.fn();
		statusMock = vi.fn().mockReturnThis(); // チェーン可能にする

		mockRequest = {};
		mockResponse = {
			json: jsonMock,
			status: statusMock,
		};
	});

	describe("GET /api/settings", () => {
		it("設定を正常に取得できる", async () => {
			// Arrange
			const mockSettings = {
				app_name: "My App",
				theme: "dark",
			};
			(settingsService.getSettings as Mock).mockResolvedValue(mockSettings);

			// Act
			await get(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.getSettings).toHaveBeenCalledTimes(1);
			expect(jsonMock).toHaveBeenCalledWith(mockSettings);
			expect(statusMock).not.toHaveBeenCalled();
		});

		it("空の設定を取得できる", async () => {
			// Arrange
			(settingsService.getSettings as Mock).mockResolvedValue({});

			// Act
			await get(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.getSettings).toHaveBeenCalledTimes(1);
			expect(jsonMock).toHaveBeenCalledWith({});
		});

		it("サービス層でエラーが発生した場合、500エラーを返す", async () => {
			// Arrange
			const error = new Error("Database connection failed");
			(settingsService.getSettings as Mock).mockRejectedValue(error);

			// Act
			await get(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.getSettings).toHaveBeenCalledTimes(1);
			expect(logger.error).toHaveBeenCalledWith(
				"Error fetching settings:",
				error,
			);
			expect(statusMock).toHaveBeenCalledWith(500);
			expect(jsonMock).toHaveBeenCalledWith({
				error: "Internal server error",
			});
		});

		it("予期しないエラーが発生した場合も500エラーを返す", async () => {
			// Arrange
			(settingsService.getSettings as Mock).mockRejectedValue(
				"Unexpected error",
			);

			// Act
			await get(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(statusMock).toHaveBeenCalledWith(500);
			expect(jsonMock).toHaveBeenCalledWith({
				error: "Internal server error",
			});
			expect(logger.error).toHaveBeenCalled();
		});
	});

	describe("PUT /api/settings", () => {
		it("設定を正常に更新できる", async () => {
			// Arrange
			const newSettings = {
				app_name: "Updated App",
				theme: "light",
			};
			mockRequest.body = newSettings;
			(settingsService.updateSettings as Mock).mockResolvedValue(undefined);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.updateSettings).toHaveBeenCalledTimes(1);
			expect(settingsService.updateSettings).toHaveBeenCalledWith(newSettings);
			expect(jsonMock).toHaveBeenCalledWith({
				success: true,
				message: "Settings updated",
			});
			expect(statusMock).not.toHaveBeenCalled();
		});

		it("空のボディで更新を呼び出せる", async () => {
			// Arrange
			mockRequest.body = {};
			(settingsService.updateSettings as Mock).mockResolvedValue(undefined);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.updateSettings).toHaveBeenCalledWith({});
			expect(jsonMock).toHaveBeenCalledWith({
				success: true,
				message: "Settings updated",
			});
		});

		it("単一の設定を更新できる", async () => {
			// Arrange
			mockRequest.body = { app_name: "New Name" };
			(settingsService.updateSettings as Mock).mockResolvedValue(undefined);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.updateSettings).toHaveBeenCalledWith({
				app_name: "New Name",
			});
			expect(jsonMock).toHaveBeenCalledWith({
				success: true,
				message: "Settings updated",
			});
		});

		it("サービス層でエラーが発生した場合、500エラーを返す", async () => {
			// Arrange
			mockRequest.body = { app_name: "Test" };
			const error = new Error("Update failed");
			(settingsService.updateSettings as Mock).mockRejectedValue(error);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.updateSettings).toHaveBeenCalledTimes(1);
			expect(logger.error).toHaveBeenCalledWith(
				"Error updating settings:",
				error,
			);
			expect(statusMock).toHaveBeenCalledWith(500);
			expect(jsonMock).toHaveBeenCalledWith({
				error: "Internal server error",
			});
		});

		it("バリデーションエラーが発生した場合も500エラーを返す", async () => {
			// Arrange
			mockRequest.body = { invalid_key: "value" };
			const error = new Error("Validation error");
			(settingsService.updateSettings as Mock).mockRejectedValue(error);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(statusMock).toHaveBeenCalledWith(500);
			expect(jsonMock).toHaveBeenCalledWith({
				error: "Internal server error",
			});
			expect(logger.error).toHaveBeenCalledWith(
				"Error updating settings:",
				error,
			);
		});

		it("複数の設定を同時に更新できる", async () => {
			// Arrange
			const multipleSettings = {
				app_name: "App",
				theme: "dark",
				language: "ja",
				timezone: "Asia/Tokyo",
			};
			mockRequest.body = multipleSettings;
			(settingsService.updateSettings as Mock).mockResolvedValue(undefined);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(settingsService.updateSettings).toHaveBeenCalledWith(
				multipleSettings,
			);
			expect(jsonMock).toHaveBeenCalledWith({
				success: true,
				message: "Settings updated",
			});
		});
	});

	describe("エラーハンドリングの一貫性", () => {
		it("GETとPUTで同じエラーレスポンス形式を返す", async () => {
			// Arrange - GET
			(settingsService.getSettings as Mock).mockRejectedValue(
				new Error("Error"),
			);

			// Act - GET
			await get(mockRequest as Request, mockResponse as Response);
			const getStatusCall = statusMock.mock.calls[0][0];
			const getJsonCall = jsonMock.mock.calls[0][0];

			// Clear mocks
			vi.clearAllMocks();
			jsonMock = vi.fn();
			statusMock = vi.fn().mockReturnThis();
			mockResponse.json = jsonMock;
			mockResponse.status = statusMock;

			// Arrange - PUT
			mockRequest.body = {};
			(settingsService.updateSettings as Mock).mockRejectedValue(
				new Error("Error"),
			);

			// Act - PUT
			await update(mockRequest as Request, mockResponse as Response);
			const putStatusCall = statusMock.mock.calls[0][0];
			const putJsonCall = jsonMock.mock.calls[0][0];

			// Assert
			expect(getStatusCall).toBe(putStatusCall); // 同じステータスコード
			expect(getJsonCall).toEqual(putJsonCall); // 同じレスポンス形式
		});
	});

	describe("ログ出力の確認", () => {
		it("GETエラー時に適切なログが出力される", async () => {
			// Arrange
			const error = new Error("Test error");
			(settingsService.getSettings as Mock).mockRejectedValue(error);

			// Act
			await get(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(logger.error).toHaveBeenCalledTimes(1);
			expect(logger.error).toHaveBeenCalledWith(
				"Error fetching settings:",
				error,
			);
		});

		it("PUTエラー時に適切なログが出力される", async () => {
			// Arrange
			mockRequest.body = {};
			const error = new Error("Test error");
			(settingsService.updateSettings as Mock).mockRejectedValue(error);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(logger.error).toHaveBeenCalledTimes(1);
			expect(logger.error).toHaveBeenCalledWith(
				"Error updating settings:",
				error,
			);
		});

		it("正常処理時はエラーログが出力されない", async () => {
			// Arrange - GET
			(settingsService.getSettings as Mock).mockResolvedValue({});

			// Act
			await get(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(logger.error).not.toHaveBeenCalled();

			// Clear
			vi.clearAllMocks();

			// Arrange - PUT
			mockRequest.body = {};
			(settingsService.updateSettings as Mock).mockResolvedValue(undefined);

			// Act
			await update(mockRequest as Request, mockResponse as Response);

			// Assert
			expect(logger.error).not.toHaveBeenCalled();
		});
	});
});
