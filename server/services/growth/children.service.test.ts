import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { children, records } from "../../../db/schema/growth.js";
import { db } from "../../db.js";
import {
	createChild,
	deleteChild,
	getChildById,
	getChildren,
	updateChild,
} from "./children.service.js";

describe("growth.children.service", () => {
	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(records);
		await db.delete(children);
	});

	describe("getChildren", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getChildren(db);
			expect(result).toEqual([]);
		});

		it("複数の子供を正しく取得できる", async () => {
			await db.insert(children).values([
				{ name: "Child 1", birth_date: new Date("2020-01-01"), sex: "male" },
				{ name: "Child 2", birth_date: new Date("2021-06-15"), sex: "female" },
			]);
			const result = await getChildren(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getChildById", () => {
		it("指定したIDの子供を正しく取得できる", async () => {
			const birthDate = new Date("2020-01-01");
			const rows = await db
				.insert(children)
				.values([{ name: "Test Child", birth_date: birthDate, sex: "male" }])
				.returning();
			const result = await getChildById(rows[0].id, db);
			expect(result.name).toEqual("Test Child");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getChildById(999, db)).rejects.toThrow(
				"Child with ID 999 not found.",
			);
		});
	});

	describe("createChild", () => {
		it("新しい子供を正しく作成できる", async () => {
			const birthDate = new Date("2020-01-01");
			const result = await createChild(
				{ name: "New Child", birth_date: birthDate, sex: "male" },
				db,
			);
			expect(result.name).toEqual("New Child");
		});
	});

	describe("updateChild", () => {
		it("既存の子供を正しく更新できる", async () => {
			const rows = await db
				.insert(children)
				.values([
					{ name: "Old Name", birth_date: new Date("2020-01-01"), sex: "male" },
				])
				.returning();
			const newBirthDate = new Date("2021-06-15");
			const result = await updateChild(
				rows[0].id,
				{ name: "Updated Name", birth_date: newBirthDate, sex: "male" },
				db,
			);
			expect(result.name).toEqual("Updated Name");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateChild(
					999,
					{ name: "Test", birth_date: new Date(), sex: "male" },
					db,
				),
			).rejects.toThrow("Child with ID 999 not found.");
		});
	});

	describe("deleteChild", () => {
		it("指定したIDの子供を正しく削除できる", async () => {
			const rows = await db
				.insert(children)
				.values([
					{
						name: "Delete Me",
						birth_date: new Date("2020-01-01"),
						sex: "male",
					},
				])
				.returning();

			await deleteChild(rows[0].id, db);
			const result = await db
				.select()
				.from(children)
				.where(sql`${children.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteChild(999, db)).rejects.toThrow(
				"Child with ID 999 not found.",
			);
		});
	});
});
