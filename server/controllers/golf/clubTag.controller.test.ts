import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import {
	clubClubTags,
	clubs,
	clubTags,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	attachTagToClub,
	createClubTag,
	deleteClubTag,
	detachTagFromClub,
	getAllClubTags,
	getClubTagsByClubId,
} from "./clubTag.controller.js";

const app = express();
app.use(express.json());

// タグ全体管理（/tags は /:id より前に登録してルートの衝突を防ぐ）
app.get("/api/golf/clubs/tags", asyncHandler(getAllClubTags));
app.post("/api/golf/clubs/tags", asyncHandler(createClubTag));
app.delete("/api/golf/clubs/tags/:tagId", asyncHandler(deleteClubTag));

// ゴルフ場別タグ管理
app.get("/api/golf/clubs/:id/tags", asyncHandler(getClubTagsByClubId));
app.post("/api/golf/clubs/:id/tags", asyncHandler(attachTagToClub));
app.delete("/api/golf/clubs/:id/tags/:tagId", asyncHandler(detachTagFromClub));

app.use(errorHandler);

describe("golf.clubTag.controller", () => {
	beforeEach(async () => {
		await db.delete(clubClubTags);
		await db.delete(clubTags);
		// clubs削除前に参照元テーブルを依存順に削除する
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);
	});

	describe("GET /api/golf/clubs/tags", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/golf/clubs/tags");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("全タグを名前順で返す", async () => {
			await db
				.insert(clubTags)
				.values([{ name: "練習向き" }, { name: "カジュアル" }]);
			const res = await request(app).get("/api/golf/clubs/tags");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
			expect(res.body[0].name).toBe("カジュアル");
			expect(res.body[1].name).toBe("練習向き");
		});
	});

	describe("POST /api/golf/clubs/tags", () => {
		it("タグを作成できる", async () => {
			const res = await request(app)
				.post("/api/golf/clubs/tags")
				.send({ name: "高級" });
			expect(res.status).toBe(201);
			expect(res.body.name).toBe("高級");
			expect(res.body.id).toBeTypeOf("number");
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/golf/clubs/tags")
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/clubs/tags/:tagId", () => {
		it("タグを削除できる", async () => {
			const rows = await db
				.insert(clubTags)
				.values({ name: "削除テスト" })
				.returning();
			const res = await request(app).delete(
				`/api/golf/clubs/tags/${rows[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/golf/clubs/tags/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/clubs/tags/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/golf/clubs/:id/tags", () => {
		it("ゴルフ場に紐付くタグ一覧を返す", async () => {
			const clubRows = await db
				.insert(clubs)
				.values({ name: "Test Club" })
				.returning();
			const tagRows = await db
				.insert(clubTags)
				.values([{ name: "カジュアル" }])
				.returning();
			await db
				.insert(clubClubTags)
				.values({ club_id: clubRows[0].id, tag_id: tagRows[0].id });

			const res = await request(app).get(
				`/api/golf/clubs/${clubRows[0].id}/tags`,
			);
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(1);
			expect(res.body[0].name).toBe("カジュアル");
		});

		it("タグなし → 空配列", async () => {
			const clubRows = await db
				.insert(clubs)
				.values({ name: "No Tag Club" })
				.returning();
			const res = await request(app).get(
				`/api/golf/clubs/${clubRows[0].id}/tags`,
			);
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});
	});

	describe("POST /api/golf/clubs/:id/tags", () => {
		it("ゴルフ場にタグを付ける", async () => {
			const clubRows = await db
				.insert(clubs)
				.values({ name: "Club A" })
				.returning();
			const tagRows = await db
				.insert(clubTags)
				.values({ name: "練習向き" })
				.returning();

			const res = await request(app)
				.post(`/api/golf/clubs/${clubRows[0].id}/tags`)
				.send({ tag_id: tagRows[0].id });
			expect(res.status).toBe(201);
			expect(res.body.club_id).toBe(clubRows[0].id);
			expect(res.body.tag_id).toBe(tagRows[0].id);
		});

		it("既に付いているタグは冪等（既存レコードを返す）", async () => {
			const clubRows = await db
				.insert(clubs)
				.values({ name: "Club B" })
				.returning();
			const tagRows = await db
				.insert(clubTags)
				.values({ name: "高級" })
				.returning();
			await db
				.insert(clubClubTags)
				.values({ club_id: clubRows[0].id, tag_id: tagRows[0].id });

			const res = await request(app)
				.post(`/api/golf/clubs/${clubRows[0].id}/tags`)
				.send({ tag_id: tagRows[0].id });
			expect(res.status).toBe(201);
		});

		it("不正なBody → 400", async () => {
			const clubRows = await db
				.insert(clubs)
				.values({ name: "Club C" })
				.returning();
			const res = await request(app)
				.post(`/api/golf/clubs/${clubRows[0].id}/tags`)
				.send({ invalid: true });
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/golf/clubs/:id/tags/:tagId", () => {
		it("ゴルフ場からタグを外せる", async () => {
			const clubRows = await db
				.insert(clubs)
				.values({ name: "Club D" })
				.returning();
			const tagRows = await db
				.insert(clubTags)
				.values({ name: "カジュアル" })
				.returning();
			await db
				.insert(clubClubTags)
				.values({ club_id: clubRows[0].id, tag_id: tagRows[0].id });

			const res = await request(app).delete(
				`/api/golf/clubs/${clubRows[0].id}/tags/${tagRows[0].id}`,
			);
			expect(res.status).toBe(204);
		});

		it("存在しない紐付け → 404", async () => {
			const clubRows = await db
				.insert(clubs)
				.values({ name: "Club E" })
				.returning();
			const res = await request(app).delete(
				`/api/golf/clubs/${clubRows[0].id}/tags/999`,
			);
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/golf/clubs/abc/tags/xyz");
			expect(res.status).toBe(400);
		});
	});
});
