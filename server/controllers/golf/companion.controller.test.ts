import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	companions,
	courses,
	holes,
	roundCompanions,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	attachCompanionToRound,
	createCompanion,
	deleteCompanion,
	detachCompanionFromRound,
	getAllCompanions,
	getCompanionsByRoundId,
	updateCompanion,
} from "./companion.controller.js";

const app = express();
app.use(express.json());

// 同伴者マスタ管理
app.get("/api/golf/companions", asyncHandler(getAllCompanions));
app.post("/api/golf/companions", asyncHandler(createCompanion));
app.put("/api/golf/companions/:companionId", asyncHandler(updateCompanion));
app.delete("/api/golf/companions/:companionId", asyncHandler(deleteCompanion));

// ラウンド別同伴者管理
app.get(
	"/api/golf/rounds/:id/companions",
	asyncHandler(getCompanionsByRoundId),
);
app.post(
	"/api/golf/rounds/:id/companions",
	asyncHandler(attachCompanionToRound),
);
app.delete(
	"/api/golf/rounds/:id/companions/:companionId",
	asyncHandler(detachCompanionFromRound),
);

app.use(errorHandler);

describe("golf.companion.controller", () => {
	beforeEach(async () => {
		await db.delete(roundCompanions);
		// rounds削除前に参照元テーブルを依存順に削除する
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(rounds);
		await db.delete(companions);
	});

	describe("GET /api/golf/companions", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/companions");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("全同伴者を名前順で返す", async () => {
			await db
				.insert(companions)
				.values([{ name: "山田太郎" }, { name: "あいうえお" }]);
			const res = await request(app).get("/api/golf/companions");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			// 名前昇順
			expect(res.body[0].name).toBe("あいうえお");
			expect(res.body[1].name).toBe("山田太郎");
		});
	});

	describe("POST /api/golf/companions", () => {
		it("同伴者を作成できる", async () => {
			const res = await request(app)
				.post("/api/golf/companions")
				.send({ name: "田中花子" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("田中花子");
			expect(res.body.id).toBeTypeOf("number");
			expect(res.body.icon).toBeNull();
		});

		it("アイコン付きで作成できる", async () => {
			const icon = "data:image/webp;base64,dGVzdA==";
			const res = await request(app)
				.post("/api/golf/companions")
				.send({ name: "佐藤隆", icon });
			expect(res.status).toBe(201);
			expect(res.body.icon).toBe(icon);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/companions")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/golf/companions/:companionId", () => {
		it("同伴者を更新できる", async () => {
			const rows = await db
				.insert(companions)
				.values({ name: "更新前" })
				.returning();
			const res = await request(app)
				.put(`/api/golf/companions/${rows[0].id}`)
				.send({ name: "更新後" });
			expect(res.status).toBe(200);
			expect(res.body.name).toBe("更新後");
		});

		it("iconをnullにクリアできる", async () => {
			const rows = await db
				.insert(companions)
				.values({
					name: "アイコンあり",
					icon: "data:image/webp;base64,dGVzdA==",
				})
				.returning();
			const res = await request(app)
				.put(`/api/golf/companions/${rows[0].id}`)
				.send({ name: "アイコンあり", icon: null });
			expect(res.status).toBe(200);
			expect(res.body.icon).toBeNull();
		});

		it("存在しないID → 404", async () => {
			const res = await request(app)
				.put("/api/golf/companions/999")
				.send({ name: "存在しない" });
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app)
				.put("/api/golf/companions/abc")
				.send({ name: "test" });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/companions/:companionId", () => {
		it("同伴者を削除できる", async () => {
			const rows = await db
				.insert(companions)
				.values({ name: "削除テスト" })
				.returning();
			const res = await request(app).delete(
				`/api/golf/companions/${rows[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/companions/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/companions/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/golf/rounds/:id/companions", () => {
		it("ラウンドに紐づく同伴者一覧を返す", async () => {
			const roundRows = await db
				.insert(rounds)
				.values({ played_at: new Date("2024-01-15") })
				.returning();
			const companionRows = await db
				.insert(companions)
				.values([{ name: "Aさん" }])
				.returning();
			await db.insert(roundCompanions).values({
				round_id: roundRows[0].id,
				companion_id: companionRows[0].id,
			});

			const res = await request(app).get(
				`/api/golf/rounds/${roundRows[0].id}/companions`,
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("Aさん");
		});

		it("同伴者なし → 空配列", async () => {
			const roundRows = await db
				.insert(rounds)
				.values({ played_at: new Date("2024-01-16") })
				.returning();
			const res = await request(app).get(
				`/api/golf/rounds/${roundRows[0].id}/companions`,
			);
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/golf/rounds/abc/companions");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/golf/rounds/:id/companions", () => {
		it("ラウンドに同伴者を紐付けられる", async () => {
			const roundRows = await db
				.insert(rounds)
				.values({ played_at: new Date("2024-02-01") })
				.returning();
			const companionRows = await db
				.insert(companions)
				.values({ name: "Bさん" })
				.returning();

			const res = await request(app)
				.post(`/api/golf/rounds/${roundRows[0].id}/companions`)
				.send({ companion_id: companionRows[0].id });
			expect(res.status).toBe(204);
		});

		it("既に紐付いている場合は冪等", async () => {
			const roundRows = await db
				.insert(rounds)
				.values({ played_at: new Date("2024-02-02") })
				.returning();
			const companionRows = await db
				.insert(companions)
				.values({ name: "Cさん" })
				.returning();
			await db.insert(roundCompanions).values({
				round_id: roundRows[0].id,
				companion_id: companionRows[0].id,
			});

			const res = await request(app)
				.post(`/api/golf/rounds/${roundRows[0].id}/companions`)
				.send({ companion_id: companionRows[0].id });
			expect(res.status).toBe(204);
		});

		it("不正なBody → 400", async () => {
			const roundRows = await db
				.insert(rounds)
				.values({ played_at: new Date("2024-02-03") })
				.returning();
			const res = await request(app)
				.post(`/api/golf/rounds/${roundRows[0].id}/companions`)
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/rounds/:id/companions/:companionId", () => {
		it("ラウンドから同伴者を外せる", async () => {
			const roundRows = await db
				.insert(rounds)
				.values({ played_at: new Date("2024-03-01") })
				.returning();
			const companionRows = await db
				.insert(companions)
				.values({ name: "Dさん" })
				.returning();
			await db.insert(roundCompanions).values({
				round_id: roundRows[0].id,
				companion_id: companionRows[0].id,
			});

			const res = await request(app).delete(
				`/api/golf/rounds/${roundRows[0].id}/companions/${companionRows[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しない紐付け → 404", async () => {
			const roundRows = await db
				.insert(rounds)
				.values({ played_at: new Date("2024-03-02") })
				.returning();
			const companionRows = await db
				.insert(companions)
				.values({ name: "Eさん" })
				.returning();

			const res = await request(app).delete(
				`/api/golf/rounds/${roundRows[0].id}/companions/${companionRows[0].id}`,
			);
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete(
				"/api/golf/rounds/abc/companions/xyz",
			);
			expect(res.status).toBe(400);
		});
	});
});
