import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { settings } from "../../db/schema/common.js";
import {
	getCommonSettings,
	upsertCommonSetting,
} from "../controllers/common.settings.controller.js";
import { db } from "../db.js";
import { errorHandler } from "../middlewares/errorHandler.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/common/settings", asyncHandler(getCommonSettings));
app.put("/api/common/settings", asyncHandler(upsertCommonSetting));
app.use(errorHandler);

describe("common.settings.controller", () => {
	beforeEach(async () => {
		await db.delete(settings);
	});

	describe("GET /api/common/settings", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/common/settings");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("設定一覧を返す", async () => {
			await db.insert(settings).values([
				{ key: "theme", value: "dark" },
				{ key: "language", value: "ja" },
			]);
			const res = await request(app).get("/api/common/settings");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("PUT /api/common/settings", () => {
		it("新しい設定を作成できる", async () => {
			const res = await request(app)
				.put("/api/common/settings")
				.send({ key: "theme", value: "dark" });

			expect(res.status).toBe(200);
			expect(res.body.key).toBe("theme");
			expect(res.body.value).toBe("dark");
		});

		it("既存の設定を更新できる", async () => {
			await request(app)
				.put("/api/common/settings")
				.send({ key: "theme", value: "dark" });

			const res = await request(app)
				.put("/api/common/settings")
				.send({ key: "theme", value: "light" });

			expect(res.status).toBe(200);
			expect(res.body.key).toBe("theme");
			expect(res.body.value).toBe("light");
		});

		it("value が null の設定を作成できる", async () => {
			const res = await request(app)
				.put("/api/common/settings")
				.send({ key: "nullable_key", value: null });

			expect(res.status).toBe(200);
			expect(res.body.key).toBe("nullable_key");
			expect(res.body.value).toBeNull();
		});

		it("value を省略して設定を作成できる", async () => {
			const res = await request(app)
				.put("/api/common/settings")
				.send({ key: "minimal_key" });

			expect(res.status).toBe(200);
			expect(res.body.key).toBe("minimal_key");
			expect(res.body.value).toBeNull();
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.put("/api/common/settings")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});

		it("key が空文字でも作成できる", async () => {
			const res = await request(app)
				.put("/api/common/settings")
				.send({ key: "", value: "test" });

			expect(res.status).toBe(200);
			expect(res.body.key).toBe("");
		});

		it("key が未指定 → 400", async () => {
			const res = await request(app)
				.put("/api/common/settings")
				.send({ value: "test" });

			expect(res.status).toBe(400);
		});
	});
});
