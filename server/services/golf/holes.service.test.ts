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
	createHole,
	deleteHole,
	getHoleById,
	getHoles,
	updateHole,
} from "./holes.service.js";

describe("golf.holes.service", () => {
	let testClubId: number;
	let testCourseId: number;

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

		// テスト用のコースを作成
		const courseRows = await db
			.insert(courses)
			.values([{ club_id: testClubId, name: "Test Course" }])
			.returning();
		testCourseId = courseRows[0].id;
	});

	describe("getHoles", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getHoles(db);
			expect(result).toEqual([]);
		});

		it("複数のホールを正しく取得できる", async () => {
			await db.insert(holes).values([
				{ course_id: testCourseId, hole_number: 1, par: 4 },
				{ course_id: testCourseId, hole_number: 2, par: 3 },
			]);
			const result = await getHoles(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getHoleById", () => {
		it("指定したIDのホールを正しく取得できる", async () => {
			const rows = await db
				.insert(holes)
				.values([{ course_id: testCourseId, hole_number: 1, par: 4 }])
				.returning();
			const result = await getHoleById(rows[0].id, db);
			expect(result.hole_number).toEqual(1);
			expect(result.par).toEqual(4);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getHoleById(999, db)).rejects.toThrow(
				"Hole with ID 999 not found.",
			);
		});
	});

	describe("createHole", () => {
		it("新しいホールを正しく作成できる", async () => {
			const result = await createHole(
				{ course_id: testCourseId, hole_number: 1, par: 5 },
				db,
			);
			expect(result.course_id).toEqual(testCourseId);
			expect(result.hole_number).toEqual(1);
			expect(result.par).toEqual(5);
		});
	});

	describe("updateHole", () => {
		it("既存のホールを正しく更新できる", async () => {
			const rows = await db
				.insert(holes)
				.values([{ course_id: testCourseId, hole_number: 1, par: 4 }])
				.returning();
			const result = await updateHole(
				rows[0].id,
				{ course_id: testCourseId, hole_number: 1, par: 5 },
				db,
			);
			expect(result.par).toEqual(5);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateHole(
					999,
					{ course_id: testCourseId, hole_number: 1, par: 4 },
					db,
				),
			).rejects.toThrow("Hole with ID 999 not found.");
		});
	});

	describe("deleteHole", () => {
		it("指定したIDのホールを正しく削除できる", async () => {
			const rows = await db
				.insert(holes)
				.values([{ course_id: testCourseId, hole_number: 1, par: 4 }])
				.returning();

			await deleteHole(rows[0].id, db);
			const result = await db
				.select()
				.from(holes)
				.where(sql`${holes.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteHole(999, db)).rejects.toThrow(
				"Hole with ID 999 not found.",
			);
		});
	});
});
