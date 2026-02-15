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
	createClub,
	deleteClub,
	getClubById,
	getClubs,
	updateClub,
} from "./clubs.service.js";

describe("golf.clubs.service", () => {
	beforeEach(async () => {
		// 外部キー制約の順序に注意してクリア
		await db.delete(scores);
		await db.delete(roundCourses);
		await db.delete(rounds);
		await db.delete(holes);
		await db.delete(courses);
		await db.delete(clubs);
	});

	describe("getClubs", () => {
		it("空のテーブルから空の配列を取得できる", async () => {
			const result = await getClubs(db);
			expect(result).toEqual([]);
		});

		it("複数のゴルフ場を正しく取得できる", async () => {
			await db.insert(clubs).values([{ name: "Club 1" }, { name: "Club 2" }]);
			const result = await getClubs(db);
			expect(result.length).toBe(2);
		});
	});

	describe("getClubById", () => {
		it("指定したIDのゴルフ場を正しく取得できる", async () => {
			const mockData = {
				name: "Test Club",
				address: "Tokyo",
				latitude: 35.6762,
				longitude: 139.6503,
			};
			const rows = await db.insert(clubs).values([mockData]).returning();
			const result = await getClubById(rows[0].id, db);
			expect(result.name).toEqual(mockData.name);
			expect(result.address).toEqual(mockData.address);
			expect(result.latitude).toEqual(mockData.latitude);
			expect(result.longitude).toEqual(mockData.longitude);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(getClubById(999, db)).rejects.toThrow(
				"Club with ID 999 not found.",
			);
		});
	});

	describe("createClub", () => {
		it("新しいゴルフ場を正しく作成できる（全フィールド）", async () => {
			const result = await createClub(
				{
					name: "New Club",
					address: "Osaka",
					latitude: 34.6937,
					longitude: 135.5023,
				},
				db,
			);
			expect(result.name).toEqual("New Club");
			expect(result.address).toEqual("Osaka");
			expect(result.latitude).toEqual(34.6937);
			expect(result.longitude).toEqual(135.5023);
		});

		it("新しいゴルフ場を正しく作成できる（最低限のフィールド）", async () => {
			const result = await createClub(
				{
					name: "Minimal Club",
					address: null,
					latitude: null,
					longitude: null,
				},
				db,
			);
			expect(result.name).toEqual("Minimal Club");
			expect(result.address).toBeNull();
			expect(result.latitude).toBeNull();
			expect(result.longitude).toBeNull();
		});
	});

	describe("updateClub", () => {
		it("既存のゴルフ場を正しく更新できる", async () => {
			const rows = await db
				.insert(clubs)
				.values([{ name: "Old Club" }])
				.returning();
			const result = await updateClub(
				rows[0].id,
				{
					name: "Updated Club",
					address: "Kyoto",
					latitude: 35.0116,
					longitude: 135.7681,
				},
				db,
			);
			expect(result.name).toEqual("Updated Club");
			expect(result.address).toEqual("Kyoto");
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(
				updateClub(
					999,
					{
						name: "Non-existent",
						address: null,
						latitude: null,
						longitude: null,
					},
					db,
				),
			).rejects.toThrow("Club with ID 999 not found.");
		});
	});

	describe("deleteClub", () => {
		it("指定したIDのゴルフ場を正しく削除できる", async () => {
			const rows = await db
				.insert(clubs)
				.values([{ name: "Club to Delete" }])
				.returning();

			await deleteClub(rows[0].id, db);
			const result = await db
				.select()
				.from(clubs)
				.where(sql`${clubs.id} = ${rows[0].id}`);
			expect(result.length).toBe(0);
		});

		it("存在しないIDを指定した場合、NotFoundErrorをスローする", async () => {
			await expect(deleteClub(999, db)).rejects.toThrow(
				"Club with ID 999 not found.",
			);
		});
	});
});
