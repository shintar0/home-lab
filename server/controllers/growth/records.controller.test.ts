import express from "express";
import asyncHandler from "express-async-handler";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { children, records } from "../../../db/schema/growth.js";
import { db } from "../../db.js";
import { errorHandler } from "../../middlewares/errorHandler.js";
import {
	createRecordController,
	deleteRecordController,
	getRecordByIdController,
	getRecordsController,
	updateRecordController,
} from "./records.controller.js";

// Express アプリを作成（Controller のみ登録）
const app = express();
app.use(express.json());

app.get("/api/growth/records", asyncHandler(getRecordsController));
app.get("/api/growth/records/:id", asyncHandler(getRecordByIdController));
app.post("/api/growth/records", asyncHandler(createRecordController));
app.put("/api/growth/records/:id", asyncHandler(updateRecordController));
app.delete("/api/growth/records/:id", asyncHandler(deleteRecordController));
app.use(errorHandler);

describe("growth.records.controller", () => {
	let testChildId: number;

	beforeEach(async () => {
		await db.delete(records);
		await db.delete(children);

		// テスト用の子供を作成
		const childRows = await db
			.insert(children)
			.values({
				name: "Test Child",
				birth_date: new Date("2020-01-01"),
				sex: "male",
			})
			.returning();
		testChildId = childRows[0].id;
	});

	describe("GET /api/growth/records", () => {
		it("空配列を返す", async () => {
			const res = await request(app).get("/api/growth/records");
			expect(res.status).toBe(200);
			expect(res.body).toEqual([]);
		});

		it("記録一覧を返す", async () => {
			await db.insert(records).values([
				{
					child_id: testChildId,
					record_date: new Date(),
					height: 100.5,
					weight: 20.3,
				},
				{
					child_id: testChildId,
					record_date: new Date(),
					height: 105.0,
					weight: 22.1,
				},
			]);
			const res = await request(app).get("/api/growth/records");
			expect(res.status).toBe(200);
			expect(res.body.length).toBe(2);
		});

		it("child_idでフィルタリングできる", async () => {
			// 別の子供を作成
			const childRows2 = await db
				.insert(children)
				.values({
					name: "Another Child",
					birth_date: new Date("2021-01-01"),
					sex: "female",
				})
				.returning();
			const anotherChildId = childRows2[0].id;

			// 2人の子供の記録を作成
			await db.insert(records).values([
				{
					child_id: testChildId,
					record_date: new Date(),
					height: 100.5,
					weight: 20.3,
				},
				{
					child_id: anotherChildId,
					record_date: new Date(),
					height: 80.0,
					weight: 12.0,
				},
			]);

			// testChildIdでフィルタリング
			const res1 = await request(app).get(
				`/api/growth/records?child_id=${testChildId}`,
			);
			expect(res1.status).toBe(200);
			expect(res1.body.length).toBe(1);
			expect(res1.body[0].child_id).toBe(testChildId);

			// anotherChildIdでフィルタリング
			const res2 = await request(app).get(
				`/api/growth/records?child_id=${anotherChildId}`,
			);
			expect(res2.status).toBe(200);
			expect(res2.body.length).toBe(1);
			expect(res2.body[0].child_id).toBe(anotherChildId);
		});

		it("不正なchild_id → 400", async () => {
			const res = await request(app).get("/api/growth/records?child_id=abc");
			expect(res.status).toBe(400);
		});
	});

	describe("GET /api/growth/records/:id", () => {
		it("指定IDの記録を返す", async () => {
			const rows = await db
				.insert(records)
				.values({
					child_id: testChildId,
					record_date: new Date(),
					height: 100.5,
					weight: 20.3,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).get(`/api/growth/records/${id}`);
			expect(res.status).toBe(200);
			expect(res.body.height).toBe(100.5);
			expect(res.body.weight).toBe(20.3);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).get("/api/growth/records/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).get("/api/growth/records/abc");
			expect(res.status).toBe(400);
		});
	});

	describe("POST /api/growth/records", () => {
		it("新規作成できる", async () => {
			const res = await request(app).post("/api/growth/records").send({
				child_id: testChildId,
				record_date: "2025-01-01",
				height: 110.0,
				weight: 25.5,
			});

			expect(res.status).toBe(201);
			expect(res.body.child_id).toBe(testChildId);
			expect(res.body.height).toBe(110.0);
			expect(res.body.weight).toBe(25.5);
		});

		it("身長のみで作成できる", async () => {
			const res = await request(app).post("/api/growth/records").send({
				child_id: testChildId,
				record_date: "2025-01-01",
				height: 110.0,
			});

			expect(res.status).toBe(201);
			expect(res.body.height).toBe(110.0);
			expect(res.body.weight).toBeNull();
		});

		it("体重のみで作成できる", async () => {
			const res = await request(app).post("/api/growth/records").send({
				child_id: testChildId,
				record_date: "2025-01-01",
				weight: 25.5,
			});

			expect(res.status).toBe(201);
			expect(res.body.height).toBeNull();
			expect(res.body.weight).toBe(25.5);
		});

		it("不正なデータ → 400", async () => {
			const res = await request(app)
				.post("/api/growth/records")
				.send({ invalid: true });

			expect(res.status).toBe(400);
		});

		it("身長も体重もない → 400", async () => {
			const res = await request(app).post("/api/growth/records").send({
				child_id: testChildId,
				record_date: "2025-01-01",
			});

			expect(res.status).toBe(400);
		});
	});

	describe("PUT /api/growth/records/:id", () => {
		it("更新できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					child_id: testChildId,
					record_date: new Date(),
					height: 100.5,
					weight: 20.3,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).put(`/api/growth/records/${id}`).send({
				child_id: testChildId,
				record_date: "2025-01-01",
				height: 105.0,
				weight: 22.0,
			});

			expect(res.status).toBe(200);
			expect(res.body.height).toBe(105.0);
			expect(res.body.weight).toBe(22.0);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).put("/api/growth/records/999").send({
				child_id: testChildId,
				record_date: "2025-01-01",
				height: 100.0,
				weight: 20.0,
			});
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).put("/api/growth/records/abc").send({
				child_id: testChildId,
				record_date: "2025-01-01",
				height: 100.0,
				weight: 20.0,
			});
			expect(res.status).toBe(400);
		});
	});

	describe("DELETE /api/growth/records/:id", () => {
		it("削除できる", async () => {
			const rows = await db
				.insert(records)
				.values({
					child_id: testChildId,
					record_date: new Date(),
					height: 100.5,
					weight: 20.3,
				})
				.returning();
			const id = rows[0].id;

			const res = await request(app).delete(`/api/growth/records/${id}`);
			expect(res.status).toBe(204);
		});

		it("存在しないID → 404", async () => {
			const res = await request(app).delete("/api/growth/records/999");
			expect(res.status).toBe(404);
		});

		it("不正なID → 400", async () => {
			const res = await request(app).delete("/api/growth/records/abc");
			expect(res.status).toBe(400);
		});
	});
});
