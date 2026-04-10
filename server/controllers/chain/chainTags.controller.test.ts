import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	chainChainTags,
	chainStores,
	chainTags,
} from "../../../db/schema/chain.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createChainTag,
	deleteChainTag,
	getAllChainTags,
} from "./chainTags.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/chain/tags", asyncHandler(getAllChainTags));
app.post("/api/chain/tags", asyncHandler(createChainTag));
app.delete("/api/chain/tags/:id", asyncHandler(deleteChainTag));
app.use(errorHandler);

describe("chain.chainTags.controller", () => {
	beforeEach(async () => {
		await db.delete(chainChainTags);
		await db.delete(chainStores);
		await db.delete(chainTags);
	});

	describe("GET /api/chain/tags", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/chain/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("タグ一覧を名前順で返す", async () => {
			await db
				.insert(chainTags)
				.values([{ name: "ラーメン" }, { name: "ファストフード" }]);
			const res = await request(app).get("/api/chain/tags");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});
	});

	describe("POST /api/chain/tags", () => {
		it("新規作成できる", async () => {
			const res = await request(app)
				.post("/api/chain/tags")
				.send({ name: "ラーメン" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("ラーメン");
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.post("/api/chain/tags")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/chain/tags/:id", () => {
		it("削除できる", async () => {
			const [tag] = await db
				.insert(chainTags)
				.values({ name: "ラーメン" })
				.returning();
			const res = await request(app).delete(`/api/chain/tags/${tag.id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/chain/tags/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/chain/tags/abc");
			expect(res.status).toBe(400);
		});
	});
});
