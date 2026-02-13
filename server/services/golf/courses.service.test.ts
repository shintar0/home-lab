import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { courses, holes, rounds, scores } from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import {
	createCourse,
	deleteCourse,
	getCourseById,
	getCourses,
	updateCourse,
} from "./courses.service.js";

describe("golf.courses.service", () => {
	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(scores);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
	});

	describe("getCourses", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getCourses(db);
			expect(result).toEqual([]);
		});

		it("複数のコースを正しく取得できる", async () => {
			await db
				.insert(courses)
				.values([{ name: "Course 1" }, { name: "Course 2" }]);
			const result = await getCourses(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getCourseById", () => {
		it("指定したIDのコースを正しく取得できる", async () => {
			const mockData = {
				name: "Test Course",
				address: "Tokyo",
				latitude: 35.6762,
				longitude: 139.6503,
			};
			const rows = await db.insert(courses).values([mockData]).returning();
			const result = await getCourseById(rows[0].id, db);
			expect(result.name).toEqual(mockData.name);
			expect(result.address).toEqual(mockData.address);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getCourseById(999, db)).rejects.toThrow(
				"Course with ID 999 not found.",
			);
		});
	});

	describe("createCourse", () => {
		it("新しいコースを正しく作成できる（全フィールド）", async () => {
			const result = await createCourse(
				{
					name: "New Course",
					address: "Osaka",
					latitude: 34.6937,
					longitude: 135.5023,
				},
				db,
			);
			expect(result.name).toEqual("New Course");
			expect(result.address).toEqual("Osaka");
		});

		it("新しいコースを正しく作成できる（最低限のフィールド）", async () => {
			const result = await createCourse(
				{
					name: "Minimal Course",
					address: null,
					latitude: null,
					longitude: null,
				},
				db,
			);
			expect(result.name).toEqual("Minimal Course");
			expect(result.address).toBeNull();
		});
	});

	describe("updateCourse", () => {
		it("既存のコースを正しく更新できる", async () => {
			const rows = await db
				.insert(courses)
				.values([{ name: "Old Course" }])
				.returning();
			const result = await updateCourse(
				rows[0].id,
				{
					name: "Updated Course",
					address: "Kyoto",
					latitude: 35.0116,
					longitude: 135.7681,
				},
				db,
			);
			expect(result.name).toEqual("Updated Course");
			expect(result.address).toEqual("Kyoto");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateCourse(
					999,
					{
						name: "Non-existent",
						address: null,
						latitude: null,
						longitude: null,
					},
					db,
				),
			).rejects.toThrow("Course with ID 999 not found.");
		});
	});

	describe("deleteCourse", () => {
		it("指定したIDのコースを正しく削除できる", async () => {
			const rows = await db
				.insert(courses)
				.values([{ name: "Course to Delete" }])
				.returning();

			await deleteCourse(rows[0].id, db);
			const result = await db
				.select()
				.from(courses)
				.where(sql`${courses.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteCourse(999, db)).rejects.toThrow(
				"Course with ID 999 not found.",
			);
		});
	});
});
