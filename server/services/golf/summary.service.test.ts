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
import { createSummaryRepository } from "../../repositories/golf/summary.repository.js";
import { getGolfSummary } from "./summary.service.js";

describe("golf.summary.service", () => {
	let testClubId: number;
	let testCourseId: number;
	let testHoleIds: number[];

	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// テスト用データを作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Test Club" }])
			.returning();
		testClubId = clubRows[0].id;

		const courseRows = await db
			.insert(courses)
			.values([{ club_id: testClubId, name: "Test Course", hole_count: 9 }])
			.returning();
		testCourseId = courseRows[0].id;

		// 9ホール作成（各ホールpar 4）
		const holeValues = Array.from({ length: 9 }, (_, i) => ({
			course_id: testCourseId,
			hole_number: i + 1,
			par: 4,
		}));
		const holeRows = await db.insert(holes).values(holeValues).returning();
		testHoleIds = holeRows.map((h) => h.id);
	});

	describe("getGolfSummary", () => {
		it("ラウンドがない場合、nullを含むサマリーを返す", async () => {
			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				createSummaryRepository(db),
			);
			expect(result.best).toBeNull();
			expect(result.latest).toBeNull();
			expect(result.average_strokes).toBeNull();
			expect(result.average_putters).toBeNull();
			expect(result.round_count).toBe(0);
		});

		it("スコアが登録されていないラウンドのみの場合、nullを返す", async () => {
			// ラウンドだけ作成（スコアなし）
			const roundRows = await db
				.insert(rounds)
				.values([{ played_at: new Date() }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: roundRows[0].id,
				course_id: testCourseId,
				order: 1,
			});

			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				createSummaryRepository(db),
			);
			expect(result.best).toBeNull();
			expect(result.latest).toBeNull();
			expect(result.round_count).toBe(0);
		});

		it("1ラウンドのスコアがある場合、正しくサマリーを返す", async () => {
			// ラウンド作成
			const roundRows = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-01-01T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: roundRows[0].id,
				course_id: testCourseId,
				order: 1,
			});

			// 全ホールのスコアを登録（各ホール5打、パター2）
			const scoreValues = testHoleIds.map((holeId) => ({
				round_id: roundRows[0].id,
				hole_id: holeId,
				strokes: 5,
				putters: 2,
			}));
			await db.insert(scores).values(scoreValues);

			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				createSummaryRepository(db),
			);
			expect(result.best).not.toBeNull();
			expect(result.best?.total_strokes).toBe(45); // 5 * 9
			expect(result.best?.total_putters).toBe(18); // 2 * 9
			expect(result.best?.club_name).toBe("Test Club");
			expect(result.best?.course_names).toBe("Test Course");
			// 1ラウンドのみなので latest も同じラウンド
			expect(result.latest).not.toBeNull();
			expect(result.latest?.total_strokes).toBe(45);
			expect(result.latest?.total_putters).toBe(18);
			expect(result.average_strokes).toBe(45);
			expect(result.average_putters).toBe(18);
			expect(result.round_count).toBe(1);
		});

		it("複数ラウンドがある場合、ベストスコアと平均を正しく計算する", async () => {
			// ラウンド1（良いスコア）
			const round1 = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-01-01T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: round1[0].id,
				course_id: testCourseId,
				order: 1,
			});
			const scores1 = testHoleIds.map((holeId) => ({
				round_id: round1[0].id,
				hole_id: holeId,
				strokes: 4,
				putters: 2,
			}));
			await db.insert(scores).values(scores1);

			// ラウンド2（悪いスコア）
			const round2 = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-02-01T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: round2[0].id,
				course_id: testCourseId,
				order: 1,
			});
			const scores2 = testHoleIds.map((holeId) => ({
				round_id: round2[0].id,
				hole_id: holeId,
				strokes: 6,
				putters: 3,
			}));
			await db.insert(scores).values(scores2);

			const result = await getGolfSummary(
				"1970-01-01",
				new Date().toISOString().split("T")[0],
				createSummaryRepository(db),
			);

			// ベストスコアはラウンド1
			expect(result.best?.total_strokes).toBe(36); // 4 * 9
			expect(result.best?.total_putters).toBe(18); // 2 * 9

			// 直近スコアはラウンド2（played_atが新しい）
			expect(result.latest?.total_strokes).toBe(54); // 6 * 9
			expect(result.latest?.total_putters).toBe(27); // 3 * 9

			// 平均: (36 + 54) / 2 = 45, (18 + 27) / 2 = 22.5
			expect(result.average_strokes).toBe(45);
			expect(result.average_putters).toBe(22.5);
			expect(result.round_count).toBe(2);
		});

		it("期間で絞り込みができる", async () => {
			// ラウンド1（2025年1月）
			const round1 = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-01-15T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: round1[0].id,
				course_id: testCourseId,
				order: 1,
			});
			const scores1 = testHoleIds.map((holeId) => ({
				round_id: round1[0].id,
				hole_id: holeId,
				strokes: 4,
				putters: 2,
			}));
			await db.insert(scores).values(scores1);

			// ラウンド2（2025年3月）
			const round2 = await db
				.insert(rounds)
				.values([{ played_at: new Date("2025-03-15T09:00:00Z") }])
				.returning();
			await db.insert(roundCourses).values({
				round_id: round2[0].id,
				course_id: testCourseId,
				order: 1,
			});
			const scores2 = testHoleIds.map((holeId) => ({
				round_id: round2[0].id,
				hole_id: holeId,
				strokes: 6,
				putters: 3,
			}));
			await db.insert(scores).values(scores2);

			// 2月1日〜2月28日で絞り込み → 該当なし
			const result1 = await getGolfSummary(
				"2025-02-01",
				"2025-02-28",
				createSummaryRepository(db),
			);
			expect(result1.round_count).toBe(0);

			// 1月1日〜1月31日で絞り込み → ラウンド1のみ
			const result2 = await getGolfSummary(
				"2025-01-01",
				"2025-01-31",
				createSummaryRepository(db),
			);
			expect(result2.round_count).toBe(1);
			expect(result2.best?.total_strokes).toBe(36);
		});
	});
});
