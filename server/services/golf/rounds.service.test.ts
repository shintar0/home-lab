import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { courses, holes, rounds, scores } from "../../../db/schema/golf.js";
import { db } from "../../db.js";
import {
	createRound,
	deleteRound,
	getRoundById,
	getRounds,
	updateRound,
} from "./rounds.service.js";

describe("golf.rounds.service", () => {
	let testCourseId: number;

	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(scores);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);

		// テスト用のコースを作成
		const courseRows = await db
			.insert(courses)
			.values([{ name: "Test Course" }])
			.returning();
		testCourseId = courseRows[0].id;
	});

	describe("getRounds", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getRounds(db);
			expect(result).toEqual([]);
		});

		it("複数のラウンドを正しく取得できる", async () => {
			const playedAt = new Date();
			await db.insert(rounds).values([
				{ course_id: testCourseId, played_at: playedAt },
				{ course_id: testCourseId, played_at: playedAt },
			]);
			const result = await getRounds(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getRoundById", () => {
		it("指定したIDのラウンドを正しく取得できる", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const rows = await db
				.insert(rounds)
				.values([{ course_id: testCourseId, played_at: playedAt }])
				.returning();
			const result = await getRoundById(rows[0].id, db);
			expect(result.course_id).toEqual(testCourseId);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getRoundById(999, db)).rejects.toThrow(
				"Round with ID 999 not found.",
			);
		});
	});

	describe("createRound", () => {
		it("新しいラウンドを正しく作成できる", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const result = await createRound(
				{ course_id: testCourseId, played_at: playedAt },
				db,
			);
			expect(result.course_id).toEqual(testCourseId);
		});
	});

	describe("updateRound", () => {
		it("既存のラウンドを正しく更新できる", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const rows = await db
				.insert(rounds)
				.values([{ course_id: testCourseId, played_at: playedAt }])
				.returning();

			const newPlayedAt = new Date("2025-02-01T10:00:00Z");
			const result = await updateRound(
				rows[0].id,
				{ course_id: testCourseId, played_at: newPlayedAt },
				db,
			);
			expect(result.played_at).toEqual(newPlayedAt);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			const playedAt = new Date();
			await expect(
				updateRound(999, { course_id: testCourseId, played_at: playedAt }, db),
			).rejects.toThrow("Round with ID 999 not found.");
		});
	});

	describe("deleteRound", () => {
		it("指定したIDのラウンドを正しく削除できる", async () => {
			const playedAt = new Date();
			const rows = await db
				.insert(rounds)
				.values([{ course_id: testCourseId, played_at: playedAt }])
				.returning();

			await deleteRound(rows[0].id, db);
			const result = await db
				.select()
				.from(rounds)
				.where(sql`${rounds.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRound(999, db)).rejects.toThrow(
				"Round with ID 999 not found.",
			);
		});
	});
});
