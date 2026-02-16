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
	createRound,
	deleteRound,
	getRoundById,
	getRounds,
	updateRound,
} from "./rounds.service.js";

describe("golf.rounds.service", () => {
	let testClubId: number;
	let testCourseId1: number;
	let testCourseId2: number;

	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// テスト用のゴルフ場とコースを作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Test Club" }])
			.returning();
		testClubId = clubRows[0].id;

		const courseRows = await db
			.insert(courses)
			.values([
				{ club_id: testClubId, name: "Course 1" },
				{ club_id: testClubId, name: "Course 2" },
			])
			.returning();
		testCourseId1 = courseRows[0].id;
		testCourseId2 = courseRows[1].id;
	});

	describe("getRounds", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getRounds(db);
			expect(result).toEqual([]);
		});

		it("複数のラウンドを正しく取得できる（コース情報含む）", async () => {
			const playedAt = new Date();
			await createRound(
				{ played_at: playedAt, course_ids: [testCourseId1] },
				db,
			);
			await createRound(
				{ played_at: playedAt, course_ids: [testCourseId1, testCourseId2] },
				db,
			);
			const result = await getRounds(db);
			expect(result.length).toBe(2);
			expect(result[0].course_ids.length).toBe(1);
			expect(result[1].course_ids.length).toBe(2);
		});
	});

	describe("getRoundById", () => {
		it("指定したIDのラウンドを正しく取得できる（コース情報含む）", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const created = await createRound(
				{ played_at: playedAt, course_ids: [testCourseId1, testCourseId2] },
				db,
			);
			const result = await getRoundById(created.id, db);

			expect(result.played_at).toEqual(playedAt);
			expect(result.courses.map((c) => c.id)).toEqual([
				testCourseId1,
				testCourseId2,
			]);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getRoundById(999, db)).rejects.toThrow(
				"Round with ID 999 not found.",
			);
		});
	});

	describe("createRound", () => {
		it("新しいラウンドを正しく作成できる（1コース）", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const result = await createRound(
				{ played_at: playedAt, course_ids: [testCourseId1] },
				db,
			);
			expect(result.played_at).toEqual(playedAt);
			expect(result.course_ids).toEqual([testCourseId1]);

			// roundCoursesが作成されていることを確認
			const rc = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${result.id}`);
			expect(rc.length).toBe(1);
			expect(rc[0].order).toBe(1);
		});

		it("新しいラウンドを正しく作成できる（2コース）", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const result = await createRound(
				{ played_at: playedAt, course_ids: [testCourseId1, testCourseId2] },
				db,
			);
			expect(result.course_ids).toEqual([testCourseId1, testCourseId2]);

			// roundCoursesが正しい順序で作成されていることを確認
			const rc = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${result.id}`);
			expect(rc.length).toBe(2);
			expect(rc.find((r) => r.order === 1)?.course_id).toBe(testCourseId1);
			expect(rc.find((r) => r.order === 2)?.course_id).toBe(testCourseId2);
		});
	});

	describe("updateRound", () => {
		it("既存のラウンドを正しく更新できる（コース変更含む）", async () => {
			const playedAt = new Date("2025-01-01T09:00:00Z");
			const created = await createRound(
				{ played_at: playedAt, course_ids: [testCourseId1] },
				db,
			);

			const newPlayedAt = new Date("2025-02-01T10:00:00Z");
			const result = await updateRound(
				created.id,
				{ played_at: newPlayedAt, course_ids: [testCourseId2, testCourseId1] },
				db,
			);
			expect(result.played_at).toEqual(newPlayedAt);
			expect(result.course_ids).toEqual([testCourseId2, testCourseId1]);

			// roundCoursesが更新されていることを確認
			const rc = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${created.id}`);
			expect(rc.length).toBe(2);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			const playedAt = new Date();
			await expect(
				updateRound(
					999,
					{ played_at: playedAt, course_ids: [testCourseId1] },
					db,
				),
			).rejects.toThrow("Round with ID 999 not found.");
		});
	});

	describe("deleteRound", () => {
		it("指定したIDのラウンドを正しく削除できる（関連roundCoursesも削除）", async () => {
			const playedAt = new Date();
			const created = await createRound(
				{ played_at: playedAt, course_ids: [testCourseId1, testCourseId2] },
				db,
			);

			await deleteRound(created.id, db);

			// ラウンドが削除されていることを確認
			const roundResult = await db
				.select()
				.from(rounds)
				.where(sql`${rounds.id} = ${created.id}`);
			expect(roundResult.length).toBe(0);

			// 関連するroundCoursesも削除されていることを確認
			const rcResult = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${created.id}`);
			expect(rcResult.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteRound(999, db)).rejects.toThrow(
				"Round with ID 999 not found.",
			);
		});
	});
});
