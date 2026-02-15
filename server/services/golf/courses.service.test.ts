import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import {
	clubs,
	courses,
	holes,
	roundCourses,
	rounds,
	scores,
} from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import {
	createCourse,
	deleteCourse,
	getCourseById,
	getCourses,
	updateCourse,
} from "./courses.service.js";

describe("golf.courses.service", () => {
	let testClubId: number;

	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// テスト用のゴルフ場を作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Test Club" }])
			.returning();
		testClubId = clubRows[0].id;
	});

	describe("getCourses", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getCourses(db);
			expect(result).toEqual([]);
		});

		it("複数のコースを正しく取得できる", async () => {
			await db.insert(courses).values([
				{ club_id: testClubId, name: "Course 1" },
				{ club_id: testClubId, name: "Course 2" },
			]);
			const result = await getCourses(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getCourseById", () => {
		it("指定したIDのコースを正しく取得できる", async () => {
			const mockData = {
				club_id: testClubId,
				name: "Test Course",
				hole_count: 18,
			};
			const rows = await db.insert(courses).values([mockData]).returning();
			const result = await getCourseById(rows[0].id, db);
			expect(result.name).toEqual(mockData.name);
			expect(result.club_id).toEqual(testClubId);
			expect(result.hole_count).toEqual(18);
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
					club_id: testClubId,
					name: "New Course",
					hole_count: 18,
				},
				db,
			);
			expect(result.name).toEqual("New Course");
			expect(result.club_id).toEqual(testClubId);
			expect(result.hole_count).toEqual(18);
		});

		it("新しいコースを正しく作成できる（最低限のフィールド）", async () => {
			const result = await createCourse(
				{
					club_id: testClubId,
					name: "Minimal Course",
					hole_count: 9,
				},
				db,
			);
			expect(result.name).toEqual("Minimal Course");
			expect(result.hole_count).toEqual(9);
		});
	});

	describe("updateCourse", () => {
		it("既存のコースを正しく更新できる", async () => {
			const rows = await db
				.insert(courses)
				.values([{ club_id: testClubId, name: "Old Course" }])
				.returning();
			const result = await updateCourse(
				rows[0].id,
				{
					club_id: testClubId,
					name: "Updated Course",
					hole_count: 18,
				},
				db,
			);
			expect(result.name).toEqual("Updated Course");
			expect(result.hole_count).toEqual(18);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateCourse(
					999,
					{
						club_id: testClubId,
						name: "Non-existent",
						hole_count: 9,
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
				.values([{ club_id: testClubId, name: "Course to Delete" }])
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
