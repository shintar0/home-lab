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
	createChainStore,
	deleteChainStore,
	getAllChainStores,
	getChainStoreById,
	updateChainStore,
} from "./chainStores.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/chain/stores", asyncHandler(getAllChainStores));
app.get("/api/chain/stores/:id", asyncHandler(getChainStoreById));
app.post("/api/chain/stores", asyncHandler(createChainStore));
app.put("/api/chain/stores/:id", asyncHandler(updateChainStore));
app.delete("/api/chain/stores/:id", asyncHandler(deleteChainStore));
app.use(errorHandler);

/** テスト用チェーン店の最低限のデータ */
const baseChainStore = {
	name: "テストチェーン",
};

describe("chain.chainStores.controller", () => {
	beforeEach(async () => {
		await db.delete(chainChainTags);
		await db.delete(chainStores);
		await db.delete(chainTags);
	});

	describe("GET /api/chain/stores", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/chain/stores");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("チェーン店一覧をタグ込みで返す", async () => {
			await db
				.insert(chainStores)
				.values([{ name: "マクドナルド" }, { name: "すき家" }]);
			const res = await request(app).get("/api/chain/stores");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body[0].tags).toEqual([]);
		});
	});

	describe("GET /api/chain/stores/:id", () => {
		it("指定IDのチェーン店をタグ込みで返す", async () => {
			const inserted = await db
				.insert(chainStores)
				.values(baseChainStore)
				.returning();
			const res = await request(app).get(`/api/chain/stores/${inserted[0].id}`);
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("テストチェーン");
			expect(res.body.tags).toEqual([]);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/chain/stores/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/chain/stores/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/chain/stores", () => {
		it("新規作成できる（最低限のフィールド）", async () => {
			const res = await request(app)
				.post("/api/chain/stores")
				.send(baseChainStore);
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("テストチェーン");
			expect(res.body.icon).toBeNull();
			expect(res.body.tags).toEqual([]);
		});

		it("タグ込みで新規作成できる", async () => {
			const [tag] = await db
				.insert(chainTags)
				.values({ name: "ファストフード" })
				.returning();
			const res = await request(app)
				.post("/api/chain/stores")
				.send({
					name: "マクドナルド",
					tag_ids: [tag.id],
				});
			expect(res.status).toBe(201);
			expect(res.body.tags.length).toBe(1);
			expect(res.body.tags[0].name).toBe("ファストフード");
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.post("/api/chain/stores")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/chain/stores/:id", () => {
		it("更新できる", async () => {
			const inserted = await db
				.insert(chainStores)
				.values(baseChainStore)
				.returning();
			const res = await request(app)
				.put(`/api/chain/stores/${inserted[0].id}`)
				.send({ name: "更新後チェーン" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("更新後チェーン");
		});

		it("タグを全置換できる", async () => {
			const [chainStore] = await db
				.insert(chainStores)
				.values(baseChainStore)
				.returning();
			const [tag1] = await db
				.insert(chainTags)
				.values({ name: "ラーメン" })
				.returning();
			const [tag2] = await db
				.insert(chainTags)
				.values({ name: "牛丼" })
				.returning();

			// tag1を付ける
			await request(app)
				.put(`/api/chain/stores/${chainStore.id}`)
				.send({ name: baseChainStore.name, tag_ids: [tag1.id] });

			// tag2に差し替える
			const res = await request(app)
				.put(`/api/chain/stores/${chainStore.id}`)
				.send({ name: baseChainStore.name, tag_ids: [tag2.id] });
			expect(res.status).toBe(200);
			expect(res.body.tags.length).toBe(1);
			expect(res.body.tags[0].name).toBe("牛丼");
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/chain/stores/9999")
				.send(baseChainStore);
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/chain/stores/abc")
				.send(baseChainStore);
			expect(res.status).toBe(400);
		});

		it("不正なBody → 400", async () => {
			const res = await request(app)
				.put("/api/chain/stores/1")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/chain/stores/:id", () => {
		it("削除できる", async () => {
			const inserted = await db
				.insert(chainStores)
				.values(baseChainStore)
				.returning();
			const res = await request(app).delete(
				`/api/chain/stores/${inserted[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/chain/stores/9999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/chain/stores/abc");
			expect(res.status).toBe(400);
		});
	});
});
