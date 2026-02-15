import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { children, records } from "../../../db/schema/growth.js";
import { db } from "../../db.js";
import {
	createRecord,
	deleteRecord,
	getRecordById,
	getRecords,
	updateRecord,
} from "./records.service.js";

describe("growth.records.service", () => {
	let testChildId: number;

	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(records);
		await db.delete(children);

		// テスト用の子供を作成
		const childRows = await db
			.insert(children)
			.values([
				{ name: "Test Child", birth_date: new Date("2020-01-01"), sex: "male" },
			])
			.returning();
		testChildId = childRows[0].id;
	});

	describe("getRecords", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getRecords(db);
			expect(result).toEqual([]);
		});

		it("複数の記録を正しく取得できる", async () => {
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
			const result = await getRecords(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getRecordById", () => {
		it("指定したIDの記録を正しく取得できる", async () => {
			const rows = await db
				.insert(records)
				.values([
					{
						child_id: testChildId,
						record_date: new Date(),
						height: 100.5,
						weight: 20.3,
					},
				])
				.returning();
			const result = await getRecordById(rows[0].id, db);
			expect(result.height).toEqual(100.5);
			expect(result.weight).toEqual(20.3);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getRecordById(999, db)).rejects.toThrow(
				"Record with ID 999 not found.",
			);
		});
	});

	describe("createRecord", () => {
		it("新しい記録を正しく作成できる", async () => {
			const recordDate = new Date("2025-01-01");
			const result = await createRecord(
				{
					child_id: testChildId,
					record_date: recordDate,
					height: 110.0,
					weight: 25.5,
				},
				db,
			);
			expect(result.child_id).toEqual(testChildId);
			expect(result.height).toEqual(110.0);
			expect(result.weight).toEqual(25.5);
		});
	});

	describe("updateRecord", () => {
		it("既存の記録を正しく更新できる", async () => {
			const rows = await db
				.insert(records)
				.values([
					{
						child_id: testChildId,
						record_date: new Date(),
						height: 100.5,
						weight: 20.3,
					},
				])
				.returning();
			const result = await updateRecord(
				rows[0].id,
				{
					child_id: testChildId,
					record_date: new Date(),
					height: 105.0,
					weight: 22.0,
				},
				db,
			);
			expect(result.height).toEqual(105.0);
			expect(result.weight).toEqual(22.0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateRecord(
					999,
					{
						child_id: testChildId,
						record_date: new Date(),
						height: 100.0,
						weight: 20.0,
					},
					db,
				),
			).rejects.toThrow("Record with ID 999 not found.");
		});
	});

	describe("deleteRecord", () => {
		it("指定したIDの記録を正しく削除できる", async () => {
			const rows = await db
				.insert(records)
				.values([
					{
						child_id: testChildId,
						record_date: new Date(),
						height: 100.5,
						weight: 20.3,
					},
				])
				.returning();

			await deleteRecord(rows[0].id, db);
			const result = await db
				.select()
				.from(records)
				.where(sql`${records.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRecord(999, db)).rejects.toThrow(
				"Record with ID 999 not found.",
			);
		});
	});
});
