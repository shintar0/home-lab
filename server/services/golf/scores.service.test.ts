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
	createScore,
	deleteScore,
	getScoreById,
	getScores,
	updateScore,
} from "./scores.service.js";

describe("golf.scores.service", () => {
	let testClubId: number;
	let testCourseId: number;
	let testHoleId: number;
	let testRoundId: number;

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

		// テスト用のホールを作成
		const holeRows = await db
			.insert(holes)
			.values([{ course_id: testCourseId, hole_number: 1, par: 4 }])
			.returning();
		testHoleId = holeRows[0].id;

		// テスト用のラウンドを作成
		const roundRows = await db
			.insert(rounds)
			.values([{ played_at: new Date() }])
			.returning();
		testRoundId = roundRows[0].id;
	});

	describe("getScores", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getScores(db);
			expect(result).toEqual([]);
		});

		it("複数のスコアを正しく取得できる", async () => {
			await db.insert(scores).values([
				{ round_id: testRoundId, hole_id: testHoleId, strokes: 4, putters: 2 },
				{ round_id: testRoundId, hole_id: testHoleId, strokes: 5, putters: 2 },
			]);
			const result = await getScores(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getScoreById", () => {
		it("指定したIDのスコアを正しく取得できる", async () => {
			const rows = await db
				.insert(scores)
				.values([
					{
						round_id: testRoundId,
						hole_id: testHoleId,
						strokes: 4,
						putters: 2,
					},
				])
				.returning();
			const result = await getScoreById(rows[0].id, db);
			expect(result.strokes).toEqual(4);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getScoreById(999, db)).rejects.toThrow(
				"Score with ID 999 not found.",
			);
		});
	});

	describe("createScore", () => {
		it("新しいスコアを正しく作成できる", async () => {
			const result = await createScore(
				{ round_id: testRoundId, hole_id: testHoleId, strokes: 5, putters: 2 },
				db,
			);
			expect(result.round_id).toEqual(testRoundId);
			expect(result.hole_id).toEqual(testHoleId);
			expect(result.strokes).toEqual(5);
			expect(result.putters).toEqual(2);
		});
	});

	describe("updateScore", () => {
		it("既存のスコアを正しく更新できる", async () => {
			const rows = await db
				.insert(scores)
				.values([
					{
						round_id: testRoundId,
						hole_id: testHoleId,
						strokes: 4,
						putters: 2,
					},
				])
				.returning();
			const result = await updateScore(
				rows[0].id,
				{ round_id: testRoundId, hole_id: testHoleId, strokes: 3, putters: 1 },
				db,
			);
			expect(result.strokes).toEqual(3);
			expect(result.putters).toEqual(1);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateScore(
					999,
					{
						round_id: testRoundId,
						hole_id: testHoleId,
						strokes: 4,
						putters: 2,
					},
					db,
				),
			).rejects.toThrow("Score with ID 999 not found.");
		});
	});

	describe("deleteScore", () => {
		it("指定したIDのスコアを正しく削除できる", async () => {
			const rows = await db
				.insert(scores)
				.values([
					{
						round_id: testRoundId,
						hole_id: testHoleId,
						strokes: 4,
						putters: 2,
					},
				])
				.returning();

			await deleteScore(rows[0].id, db);
			const result = await db
				.select()
				.from(scores)
				.where(sql`${scores.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteScore(999, db)).rejects.toThrow(
				"Score with ID 999 not found.",
			);
		});
	});
});
