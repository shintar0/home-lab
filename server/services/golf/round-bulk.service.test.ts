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
import { createRoundBulkRepository } from "../../repositories/golf/roundBulk.repository.js";
import {
	createRoundBulk,
	deleteRoundBulk,
	updateRoundBulk,
} from "./round-bulk.service.js";

describe("golf.round-bulk.service", () => {
	let existingClubId: number;
	let existingCourseId: number;
	let existingHoleIds: number[];

	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);

		// 既存のテストデータを作成
		const clubRows = await db
			.insert(clubs)
			.values([{ name: "Existing Club" }])
			.returning();
		existingClubId = clubRows[0].id;

		const courseRows = await db
			.insert(courses)
			.values([
				{ club_id: existingClubId, name: "Existing Course", hole_count: 9 },
			])
			.returning();
		existingCourseId = courseRows[0].id;

		// 9ホール作成
		const holeValues = Array.from({ length: 9 }, (_, i) => ({
			course_id: existingCourseId,
			hole_number: i + 1,
			par: 4,
		}));
		const holeRows = await db.insert(holes).values(holeValues).returning();
		existingHoleIds = holeRows.map((h) => h.id);
	});

	describe("createRoundBulk", () => {
		it("既存のゴルフ場・コースを使ってラウンドを作成できる", async () => {
			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
				},
				createRoundBulkRepository(db),
			);

			expect(result.round_id).toBeDefined();
			expect(result.club_id).toBe(existingClubId);
			expect(result.course_ids).toEqual([existingCourseId]);
			expect(result.score_ids).toEqual([]);
		});

		it("新規ゴルフ場・コースを作成してラウンドを作成できる", async () => {
			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: {
						type: "new",
						name: "New Club",
						address: "Test Address",
					},
					courses: [
						{
							type: "new",
							name: "New Course",
							hole_count: 9,
							holes: Array.from({ length: 9 }, (_, i) => ({
								hole_number: i + 1,
								par: 4,
							})),
						},
					],
				},
				createRoundBulkRepository(db),
			);

			expect(result.round_id).toBeDefined();
			expect(result.club_id).not.toBe(existingClubId);
			expect(result.course_ids.length).toBe(1);
			expect(result.course_ids[0]).not.toBe(existingCourseId);

			// 新規ゴルフ場が作成されたことを確認
			const newClub = await db
				.select()
				.from(clubs)
				.where(sql`${clubs.id} = ${result.club_id}`);
			expect(newClub[0].name).toBe("New Club");

			// 新規コースとホールが作成されたことを確認
			const newHoles = await db
				.select()
				.from(holes)
				.where(sql`${holes.course_id} = ${result.course_ids[0]}`);
			expect(newHoles.length).toBe(9);
		});

		it("スコア付きでラウンドを作成できる", async () => {
			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
					scores: existingHoleIds.map((holeId) => ({
						hole_id: holeId,
						strokes: 5,
						putters: 2,
					})),
				},
				createRoundBulkRepository(db),
			);

			expect(result.score_ids.length).toBe(9);

			// スコアが登録されたことを確認
			const insertedScores = await db
				.select()
				.from(scores)
				.where(sql`${scores.round_id} = ${result.round_id}`);
			expect(insertedScores.length).toBe(9);
		});

		it("2コースでラウンドを作成できる", async () => {
			// 追加コースを作成
			const course2 = await db
				.insert(courses)
				.values([
					{ club_id: existingClubId, name: "Existing Course 2", hole_count: 9 },
				])
				.returning();

			const result = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [
						{ type: "existing", course_id: existingCourseId },
						{ type: "existing", course_id: course2[0].id },
					],
				},
				createRoundBulkRepository(db),
			);

			expect(result.course_ids.length).toBe(2);
			expect(result.course_ids).toEqual([existingCourseId, course2[0].id]);

			// roundCoursesが正しく作成されたことを確認
			const rc = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${result.round_id}`);
			expect(rc.length).toBe(2);
			expect(rc.find((r) => r.order === 1)?.course_id).toBe(existingCourseId);
			expect(rc.find((r) => r.order === 2)?.course_id).toBe(course2[0].id);
		});

		it("存在しないclub_idを指定するとNotFoundErrorをスローする", async () => {
			await expect(
				createRoundBulk(
					{
						played_at: new Date("2025-01-01T09:00:00Z"),
						club: { type: "existing", club_id: 99999 },
						courses: [{ type: "existing", course_id: existingCourseId }],
					},
					createRoundBulkRepository(db),
				),
			).rejects.toThrow("Club with ID 99999 not found.");
		});

		it("存在しないcourse_idを指定するとNotFoundErrorをスローする", async () => {
			await expect(
				createRoundBulk(
					{
						played_at: new Date("2025-01-01T09:00:00Z"),
						club: { type: "existing", club_id: existingClubId },
						courses: [{ type: "existing", course_id: 99999 }],
					},
					createRoundBulkRepository(db),
				),
			).rejects.toThrow("Course with ID 99999 not found.");
		});
	});

	describe("updateRoundBulk", () => {
		it("既存ラウンドを別コース・スコア付きで更新できる", async () => {
			const created = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
				},
				createRoundBulkRepository(db),
			);

			const secondCourseRows = await db
				.insert(courses)
				.values([
					{ club_id: existingClubId, name: "Existing Course 2", hole_count: 9 },
				])
				.returning();
			const secondCourseId = secondCourseRows[0].id;
			const secondHoleValues = Array.from({ length: 9 }, (_, i) => ({
				course_id: secondCourseId,
				hole_number: i + 1,
				par: 4,
			}));
			await db.insert(holes).values(secondHoleValues);

			const insertedHoles = await db
				.select()
				.from(holes)
				.where(sql`${holes.course_id} = ${secondCourseId}`)
				.orderBy(holes.hole_number);

			const updated = await updateRoundBulk(
				created.round_id,
				{
					played_at: new Date("2025-02-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: secondCourseId }],
					scores: insertedHoles.map((hole) => ({
						hole_id: hole.id,
						strokes: 5,
						putters: 2,
					})),
				},
				createRoundBulkRepository(db),
			);

			const roundCourseRows = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${created.round_id}`);

			const scoreRows = await db
				.select()
				.from(scores)
				.where(sql`${scores.round_id} = ${created.round_id}`);

			expect(updated.round_id).toBe(created.round_id);
			expect(updated.course_ids).toEqual([secondCourseId]);
			expect(roundCourseRows.length).toBe(1);
			expect(roundCourseRows[0].course_id).toBe(secondCourseId);
			expect(scoreRows.length).toBe(9);
		});

		it("存在しないラウンドIDはNotFoundErrorを返す", async () => {
			await expect(
				updateRoundBulk(
					99999,
					{
						played_at: new Date("2025-02-01T09:00:00Z"),
						club: { type: "existing", club_id: existingClubId },
						courses: [{ type: "existing", course_id: existingCourseId }],
					},
					createRoundBulkRepository(db),
				),
			).rejects.toThrow("Round with ID 99999 not found.");
		});
	});

	describe("deleteRoundBulk", () => {
		it("ラウンドを紐付けごと削除できる", async () => {
			const created = await createRoundBulk(
				{
					played_at: new Date("2025-01-01T09:00:00Z"),
					club: { type: "existing", club_id: existingClubId },
					courses: [{ type: "existing", course_id: existingCourseId }],
					scores: existingHoleIds.map((holeId) => ({
						hole_id: holeId,
						strokes: 5,
						putters: 2,
					})),
				},
				createRoundBulkRepository(db),
			);

			await deleteRoundBulk(created.round_id, createRoundBulkRepository(db));

			const roundRows = await db
				.select()
				.from(rounds)
				.where(sql`${rounds.id} = ${created.round_id}`);
			const roundCourseRows = await db
				.select()
				.from(roundCourses)
				.where(sql`${roundCourses.round_id} = ${created.round_id}`);
			const scoreRows = await db
				.select()
				.from(scores)
				.where(sql`${scores.round_id} = ${created.round_id}`);

			expect(roundRows.length).toBe(0);
			expect(roundCourseRows.length).toBe(0);
			expect(scoreRows.length).toBe(0);
		});

		it("存在しないラウンドIDはNotFoundErrorを返す", async () => {
			await expect(
				deleteRoundBulk(99999, createRoundBulkRepository(db)),
			).rejects.toThrow("Round with ID 99999 not found.");
		});
	});
});
